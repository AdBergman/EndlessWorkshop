package ewshop.app.sitedb;

import org.flywaydb.core.Flyway;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.sql.Clob;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * One-time copy of the site's database from Postgres (Neon) into a new site.sqlite file.
 *
 * <p>The target is created with the SQLite Flyway schema ({@code classpath:db/sqlite}) and then
 * filled table by table from the source. Rows keep their ids and their physical order, so the
 * ordered tech list of every saved build survives. The copy is written to a {@code .partial}
 * file and only renamed to the target name once row counts, the foreign key check and the
 * integrity check all pass. An existing target is never overwritten.
 *
 * <p>Run it with the source connection in environment variables, which are never printed:
 * {@code EWSHOP_COPY_SOURCE_URL}, {@code EWSHOP_COPY_SOURCE_USER}, {@code EWSHOP_COPY_SOURCE_PASSWORD}.
 * The only argument is the target file path.
 */
public final class PostgresToSqliteCopy {

    /** Text form SQLite stores timestamps in (xerial {@code date_class=TEXT}, default format). */
    public static final DateTimeFormatter SQLITE_TIMESTAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS");

    /** Regular expression matching {@link #SQLITE_TIMESTAMP} values. */
    public static final String SQLITE_TIMESTAMP_PATTERN = "\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}\\.\\d{3}";

    static final String SCHEMA_LOCATION = "classpath:db/sqlite";

    private static final String SOURCE_URL_ENV = "EWSHOP_COPY_SOURCE_URL";
    private static final String SOURCE_USER_ENV = "EWSHOP_COPY_SOURCE_USER";
    private static final String SOURCE_PASSWORD_ENV = "EWSHOP_COPY_SOURCE_PASSWORD";
    private static final Set<String> IGNORED_SOURCE_TABLES = Set.of("flyway_schema_history");
    private static final int BATCH_SIZE = 500;

    private PostgresToSqliteCopy() {
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 1) {
            System.err.println("Usage: PostgresToSqliteCopy <target site.sqlite path>");
            System.err.println("Source connection comes from " + SOURCE_URL_ENV + ", " + SOURCE_USER_ENV
                    + " and " + SOURCE_PASSWORD_ENV + ".");
            System.exit(2);
        }
        String sourceUrl = requiredEnv(SOURCE_URL_ENV);
        String sourceUser = requiredEnv(SOURCE_USER_ENV);
        String sourcePassword = requiredEnv(SOURCE_PASSWORD_ENV);

        CopyReport report;
        try (Connection source = DriverManager.getConnection(sourceUrl, sourceUser, sourcePassword)) {
            source.setReadOnly(true);
            report = copy(source, Path.of(args[0]));
        }
        System.out.println(report.describe());
    }

    /**
     * Copies every table of the SQLite site schema from {@code source} into a new file at {@code target}.
     */
    public static CopyReport copy(Connection source, Path target) throws SQLException, IOException {
        Path absoluteTarget = target.toAbsolutePath();
        Path partial = absoluteTarget.resolveSibling(absoluteTarget.getFileName() + ".partial");
        if (Files.exists(absoluteTarget)) {
            throw new IllegalStateException("Target already exists, refusing to overwrite: " + absoluteTarget);
        }
        if (Files.exists(partial)) {
            throw new IllegalStateException("A previous partial copy exists; delete it first: " + partial);
        }
        Files.createDirectories(absoluteTarget.getParent());

        String targetUrl = "jdbc:sqlite:" + partial.toString().replace('\\', '/') + "?date_class=TEXT";
        Flyway.configure()
                .dataSource(targetUrl, null, null)
                .locations(SCHEMA_LOCATION)
                .load()
                .migrate();

        CopyReport report;
        try (Connection sqlite = DriverManager.getConnection(targetUrl)) {
            report = copyTables(source, sqlite);
            verify(sqlite);
        }
        Files.move(partial, absoluteTarget, StandardCopyOption.ATOMIC_MOVE);
        return report;
    }

    private static CopyReport copyTables(Connection source, Connection sqlite) throws SQLException {
        try (Statement statement = sqlite.createStatement()) {
            statement.execute("PRAGMA foreign_keys = OFF");
        }
        Map<String, String> sourceTables = sourceTables(source);
        Set<String> targetTables = new TreeSet<>();
        Map<String, Long> copiedRows = new LinkedHashMap<>();
        List<String> warnings = new ArrayList<>();

        for (String table : targetTableNames(sqlite)) {
            targetTables.add(table);
            String sourceTable = sourceTables.get(table);
            if (sourceTable == null) {
                warnings.add("table " + table + " does not exist in the source; left empty");
                copiedRows.put(table, 0L);
                continue;
            }
            copiedRows.put(table, copyTable(source, sourceTable, sqlite, table, warnings));
        }

        for (String sourceTable : sourceTables.keySet()) {
            if (!targetTables.contains(sourceTable) && !IGNORED_SOURCE_TABLES.contains(sourceTable)) {
                warnings.add("source table " + sourceTable + " is not part of the site schema; not copied");
            }
        }
        return new CopyReport(copiedRows, warnings);
    }

    private static long copyTable(
            Connection source,
            String sourceTable,
            Connection sqlite,
            String table,
            List<String> warnings
    ) throws SQLException {
        List<TargetColumn> targetColumns = targetColumns(sqlite, table);
        Map<String, String> sourceColumns = sourceColumns(source, sourceTable);

        List<TargetColumn> copied = new ArrayList<>();
        for (TargetColumn column : targetColumns) {
            if (sourceColumns.containsKey(column.name())) {
                copied.add(column);
            } else if (column.notNull() && !column.hasDefault() && !column.primaryKey()) {
                throw new IllegalStateException("Required column " + table + "." + column.name()
                        + " has no source column");
            } else {
                warnings.add("column " + table + "." + column.name() + " does not exist in the source; left at its default");
            }
        }
        Set<String> targetNames = targetColumns.stream().map(TargetColumn::name).collect(Collectors.toSet());
        for (String sourceColumn : sourceColumns.keySet()) {
            if (!targetNames.contains(sourceColumn)) {
                warnings.add("source column " + table + "." + sourceColumn + " is not part of the site schema; not copied");
            }
        }

        String select = "SELECT " + copied.stream()
                .map(column -> quote(sourceColumns.get(column.name())))
                .collect(Collectors.joining(", "))
                + " FROM " + quote(sourceTable) + " ORDER BY " + orderBy(source, targetColumns, sourceColumns);
        String insert = "INSERT INTO " + quote(table) + " ("
                + copied.stream().map(column -> quote(column.name())).collect(Collectors.joining(", "))
                + ") VALUES (" + copied.stream().map(column -> "?").collect(Collectors.joining(", ")) + ")";

        sqlite.setAutoCommit(false);
        long rows = 0;
        try (Statement query = source.createStatement();
             ResultSet resultSet = query.executeQuery(select);
             PreparedStatement statement = sqlite.prepareStatement(insert)) {
            while (resultSet.next()) {
                for (int index = 0; index < copied.size(); index++) {
                    statement.setObject(index + 1, sqliteValue(resultSet, index + 1, copied.get(index), table));
                }
                statement.addBatch();
                rows++;
                if (rows % BATCH_SIZE == 0) {
                    statement.executeBatch();
                }
            }
            statement.executeBatch();
            sqlite.commit();
        } catch (SQLException | RuntimeException ex) {
            sqlite.rollback();
            throw ex;
        } finally {
            sqlite.setAutoCommit(true);
        }

        long sourceRows = count(source, quote(sourceTable));
        long targetRows = count(sqlite, quote(table));
        if (sourceRows != targetRows || targetRows != rows) {
            throw new IllegalStateException("Row count mismatch for " + table + ": source " + sourceRows
                    + ", copied " + rows + ", target " + targetRows);
        }
        return rows;
    }

    /**
     * Primary key order where there is one. Tables without a primary key (the element
     * collections such as the tech list of a saved build) keep the source's physical row order,
     * which is the order the site reads them back in today.
     */
    private static String orderBy(Connection source, List<TargetColumn> targetColumns, Map<String, String> sourceColumns)
            throws SQLException {
        List<String> primaryKey = targetColumns.stream()
                .filter(TargetColumn::primaryKey)
                .sorted((left, right) -> Integer.compare(left.primaryKeyPosition(), right.primaryKeyPosition()))
                .map(column -> quote(sourceColumns.get(column.name())))
                .toList();
        if (!primaryKey.isEmpty()) {
            return String.join(", ", primaryKey);
        }
        String product = source.getMetaData().getDatabaseProductName().toLowerCase(Locale.ROOT);
        if (product.contains("postgres")) {
            return "ctid";
        }
        if (product.contains("h2")) {
            return "_ROWID_";
        }
        throw new IllegalStateException("No physical row order known for source database " + product);
    }

    private static Object sqliteValue(ResultSet resultSet, int index, TargetColumn column, String table) throws SQLException {
        if (column.isTimestamp()) {
            LocalDateTime value = resultSet.getObject(index, LocalDateTime.class);
            return value == null ? null : value.truncatedTo(ChronoUnit.MILLIS).format(SQLITE_TIMESTAMP);
        }
        Object value = resultSet.getObject(index);
        if (value == null) {
            return null;
        }
        if (value instanceof Boolean flag) {
            return flag ? 1 : 0;
        }
        if (value instanceof UUID uuid) {
            return uuid.toString();
        }
        if (value instanceof Clob clob) {
            return clob.getSubString(1, Math.toIntExact(clob.length()));
        }
        if (value instanceof String || value instanceof Integer || value instanceof Long || value instanceof Short
                || value instanceof Double || value instanceof Float || value instanceof byte[]) {
            return value;
        }
        if (value instanceof BigDecimal || value instanceof BigInteger) {
            return value.toString();
        }
        if (value.getClass().getName().equals("org.postgresql.util.PGobject")) {
            return value.toString();
        }
        throw new IllegalStateException("Unsupported value type " + value.getClass().getName()
                + " in " + table + "." + column.name());
    }

    private static void verify(Connection sqlite) throws SQLException {
        try (Statement statement = sqlite.createStatement()) {
            try (ResultSet violations = statement.executeQuery("PRAGMA foreign_key_check")) {
                if (violations.next()) {
                    throw new IllegalStateException("Foreign key check failed in table " + violations.getString(1)
                            + " (row " + violations.getLong(2) + ", parent " + violations.getString(3) + ")");
                }
            }
            try (ResultSet integrity = statement.executeQuery("PRAGMA integrity_check")) {
                integrity.next();
                String result = integrity.getString(1);
                if (!"ok".equals(result)) {
                    throw new IllegalStateException("Integrity check failed: " + result);
                }
            }
        }
    }

    private static List<String> targetTableNames(Connection sqlite) throws SQLException {
        List<String> tables = new ArrayList<>();
        try (Statement statement = sqlite.createStatement();
             ResultSet resultSet = statement.executeQuery(
                     "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' "
                             + "AND name <> 'flyway_schema_history' ORDER BY rowid")) {
            while (resultSet.next()) {
                tables.add(resultSet.getString(1));
            }
        }
        return tables;
    }

    private static List<TargetColumn> targetColumns(Connection sqlite, String table) throws SQLException {
        List<TargetColumn> columns = new ArrayList<>();
        try (Statement statement = sqlite.createStatement();
             ResultSet resultSet = statement.executeQuery("PRAGMA table_info(" + quote(table) + ")")) {
            while (resultSet.next()) {
                columns.add(new TargetColumn(
                        resultSet.getString("name").toLowerCase(Locale.ROOT),
                        resultSet.getString("type").toUpperCase(Locale.ROOT),
                        resultSet.getInt("notnull") == 1,
                        resultSet.getString("dflt_value") != null,
                        resultSet.getInt("pk")));
            }
        }
        return columns;
    }

    private static Map<String, String> sourceTables(Connection source) throws SQLException {
        Map<String, String> tables = new LinkedHashMap<>();
        DatabaseMetaData metaData = source.getMetaData();
        try (ResultSet resultSet = metaData.getTables(source.getCatalog(), source.getSchema(), "%", new String[]{"TABLE"})) {
            while (resultSet.next()) {
                String name = resultSet.getString("TABLE_NAME");
                tables.put(name.toLowerCase(Locale.ROOT), name);
            }
        }
        return tables;
    }

    private static Map<String, String> sourceColumns(Connection source, String sourceTable) throws SQLException {
        Map<String, String> columns = new LinkedHashMap<>();
        DatabaseMetaData metaData = source.getMetaData();
        try (ResultSet resultSet = metaData.getColumns(source.getCatalog(), source.getSchema(), sourceTable, "%")) {
            while (resultSet.next()) {
                // The table name is a LIKE pattern, so '_' also matches other tables.
                if (!sourceTable.equals(resultSet.getString("TABLE_NAME"))) {
                    continue;
                }
                String name = resultSet.getString("COLUMN_NAME");
                columns.put(name.toLowerCase(Locale.ROOT), name);
            }
        }
        return columns;
    }

    private static long count(Connection connection, String quotedTable) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet resultSet = statement.executeQuery("SELECT COUNT(*) FROM " + quotedTable)) {
            resultSet.next();
            return resultSet.getLong(1);
        }
    }

    private static String quote(String identifier) {
        return "\"" + identifier.replace("\"", "\"\"") + "\"";
    }

    private static String requiredEnv(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Environment variable " + name + " is not set");
        }
        return value;
    }

    private record TargetColumn(String name, String type, boolean notNull, boolean hasDefault, int primaryKeyPosition) {

        boolean primaryKey() {
            return primaryKeyPosition > 0;
        }

        boolean isTimestamp() {
            return type.startsWith("TIMESTAMP");
        }
    }

    /** Rows copied per table, in schema order, and everything the copy left out. */
    public record CopyReport(Map<String, Long> copiedRows, List<String> warnings) {

        public CopyReport {
            copiedRows = Map.copyOf(copiedRows);
            warnings = List.copyOf(warnings);
        }

        public long rowsFor(String table) {
            return copiedRows.getOrDefault(table, 0L);
        }

        String describe() {
            StringBuilder text = new StringBuilder("Copy complete.\n");
            new TreeSet<>(copiedRows.keySet()).forEach(table ->
                    text.append(String.format("  %-45s %d rows%n", table, copiedRows.get(table))));
            if (!warnings.isEmpty()) {
                text.append("Left out (check these):\n");
                warnings.forEach(warning -> text.append("  - ").append(warning).append('\n'));
            }
            return text.toString();
        }
    }
}
