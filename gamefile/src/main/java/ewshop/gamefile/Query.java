package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;

import ewshop.domain.Completeness;
import java.lang.reflect.RecordComponent;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.function.Function;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.SimplePropertyRowMapper;
import org.springframework.jdbc.core.SingleColumnRowMapper;
import org.springframework.jdbc.core.simple.JdbcClient.StatementSpec;

/**
 * A question to the file that never stops the start. A row that lacks something is left out. If a value has another form than the question
 * expects, SQLite answers none of it, and then there are no rows. Both are reported.
 */
record Query(StatementSpec statement, BadRecords bad) {
    private static final Set<Class<?>> WHOLE = Set.of(int.class, Integer.class, long.class, Long.class, boolean.class, Boolean.class);

    Query param(String name, Object value) {
        return new Query(statement.param(name, value), bad);
    }

    /** @param type a record with a part for each column, or a simple type for the only column */
    <T> Rows<T> query(Class<T> type) {
        Map<String, Class<?>> parts = Stream.ofNullable(type.getRecordComponents()).flatMap(Stream::of)
                .collect(toMap(part -> part.getName().toLowerCase(Locale.ROOT), RecordComponent::getType));
        RowMapper<T> mapper = type.isRecord() ? new SimplePropertyRowMapper<>(type) : new SingleColumnRowMapper<>(type);
        try {
            return rows(statement.query((row, number) -> readOrLeaveOut(row, type, () -> {
                mustBeNumbers(row, parts);
                return mapper.mapRow(row, number);
            })).list().stream().filter(Objects::nonNull).toList(), type);
        } catch (DataAccessException e) {
            bad.leaveOutRow("The game data file has nothing to read for " + nameOf(type) + ": " + NestedExceptionUtils.getMostSpecificCause(e));
            return rows(List.of(), type);
        }
    }

    private <T> Rows<T> rows(List<T> rows, Class<T> type) {
        return new Rows<>(rows, nameOf(type), bad);
    }

    private <T> @Nullable T readOrLeaveOut(ResultSet row, Class<T> type, Callable<@Nullable T> reading) throws SQLException {
        String why;
        try {
            T value = reading.call();
            List<String> missing = value == null ? List.of() : Completeness.missingIn(value);
            if (missing.isEmpty()) {
                return value;
            }
            why = "has no " + missing;
        } catch (Exception e) {
            why = NestedExceptionUtils.getMostSpecificCause(e).getMessage();
        }
        bad.leaveOutRow(row.getString(1) + ", " + nameOf(type) + ": " + why);
        return null;
    }

    /**
     * SQLite would give 0 for a word, and 2 for 2.5.
     *
     * @param parts the types by the name of the column, without its underscores
     */
    private static void mustBeNumbers(ResultSet row, Map<String, Class<?>> parts) throws SQLException {
        ResultSetMetaData columns = row.getMetaData();
        for (int column = 1; column <= columns.getColumnCount(); column++) {
            String name = columns.getColumnLabel(column);
            Class<?> type = parts.getOrDefault(name.replace("_", "").toLowerCase(Locale.ROOT), Object.class);
            boolean isWhole = WHOLE.contains(type);
            if (isWhole || type == BigDecimal.class) {
                Object value = row.getObject(column);
                if (value instanceof String || isWhole && value instanceof Double) {
                    throw new IllegalStateException(name + " is no " + (isWhole ? "whole " : "") + "number: " + value);
                }
            }
        }
    }

    /** With the reader that asks, such as {@code TraitReader.Row}. */
    private static String nameOf(Class<?> type) {
        return type.getName().replaceFirst(".*\\.", "").replace('$', '.');
    }

    record Rows<T>(List<T> list, String name, BadRecords bad) {
        Stream<T> stream() {
            return list.stream();
        }

        /** The first, if there are several. */
        Optional<T> optional() {
            return list.stream().findFirst();
        }

        /** For what each has only once. Of two the first stays, and the other is reported. */
        <K, V> Map<K, V> toMap(Function<T, K> key, Function<T, V> value) {
            Map<K, V> map = new HashMap<>();
            for (T row : list) {
                V other = map.putIfAbsent(key.apply(row), value.apply(row));
                if (other != null && !other.equals(value.apply(row))) {
                    bad.leaveOutRow(key.apply(row) + " has more than one " + name);
                }
            }
            return map;
        }
    }
}
