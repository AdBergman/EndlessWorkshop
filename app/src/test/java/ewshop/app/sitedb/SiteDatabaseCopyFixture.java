package ewshop.app.sitedb;

import org.flywaydb.core.Flyway;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * A stand-in for today's Postgres site database: an H2 database in PostgreSQL mode built by the
 * same Flyway migrations as dev (seeded game data included), plus saved builds whose tech lists
 * are deliberately not in sorted order.
 */
final class SiteDatabaseCopyFixture {

    static final UUID FIRST_BUILD = UUID.fromString("0b6d1c1e-7a52-4c55-9d7e-1f0d8b1e2a01");
    static final UUID SECOND_BUILD = UUID.fromString("9f3c2b4a-1d2e-4f5a-8b6c-7d8e9f0a1b02");
    static final LocalDateTime FIRST_CREATED = LocalDateTime.of(2026, 3, 28, 14, 30, 15, 123_456_000);
    static final LocalDateTime SECOND_CREATED = LocalDateTime.of(2026, 12, 22, 23, 59, 59, 999_000_000);
    static final List<String> FIRST_TECHS = List.of("Technology_C", "Technology_A", "Technology_B");
    static final List<String> SECOND_TECHS = List.of("Technology_Z", "Technology_Y");

    private SiteDatabaseCopyFixture() {
    }

    static Connection openSource() throws SQLException {
        String url = "jdbc:h2:mem:site_copy_source_" + UUID.randomUUID()
                + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";
        Flyway.configure()
                .dataSource(url, "sa", "")
                .locations("classpath:db/migration/common", "classpath:db/migration/dev")
                .load()
                .migrate();

        Connection source = DriverManager.getConnection(url, "sa", "");
        long first = insertBuild(source, FIRST_BUILD, "First build", "Kin", FIRST_CREATED);
        long second = insertBuild(source, SECOND_BUILD, null, "Tahuk", SECOND_CREATED);
        // Interleave the two lists so physical order differs from both id and value order.
        insertTech(source, first, FIRST_TECHS.get(0));
        insertTech(source, second, SECOND_TECHS.get(0));
        insertTech(source, first, FIRST_TECHS.get(1));
        insertTech(source, second, SECOND_TECHS.get(1));
        insertTech(source, first, FIRST_TECHS.get(2));
        return source;
    }

    static long count(Connection connection, String table) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet resultSet = statement.executeQuery("SELECT COUNT(*) FROM " + table)) {
            resultSet.next();
            return resultSet.getLong(1);
        }
    }

    private static long insertBuild(Connection source, UUID uuid, String name, String faction, LocalDateTime createdAt)
            throws SQLException {
        try (PreparedStatement statement = source.prepareStatement(
                "INSERT INTO shared_tech_builds (created_at, name, uuid, faction) VALUES (?, ?, ?, ?)",
                Statement.RETURN_GENERATED_KEYS)) {
            statement.setObject(1, createdAt);
            statement.setString(2, name);
            statement.setObject(3, uuid);
            statement.setString(4, faction);
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                keys.next();
                return keys.getLong(1);
            }
        }
    }

    private static void insertTech(Connection source, long buildId, String techId) throws SQLException {
        try (PreparedStatement statement = source.prepareStatement(
                "INSERT INTO shared_tech_build_techs (build_id, tech_id) VALUES (?, ?)")) {
            statement.setLong(1, buildId);
            statement.setString(2, techId);
            statement.executeUpdate();
        }
    }
}
