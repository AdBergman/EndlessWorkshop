package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * The export's tables as the readers use them. Its {@code derived_fields} hold a JSON value for each path and field, and its
 * {@code derived_links} the record behind each key in such a value.
 */
record Export(JdbcClient database, BadRecords bad) {
    private record Field(String path, String value) {}

    private record Link(String path, String place, String toPath) {}

    JdbcClient.StatementSpec sql(String sql) {
        return database.sql(sql);
    }

    /** For fields that a reader joins in its own SQL. */
    void needs(String... fields) {
        Set<String> there = Set.copyOf(sql("SELECT DISTINCT field FROM derived_fields").query(String.class).list());
        for (String field : fields) {
            reportIf(!there.contains(field), field);
        }
    }

    /** If Atelier renames a field, every page loses something. The site shows what is left, and says loudly what is gone. */
    private void reportIf(boolean nothingToRead, String field) {
        if (nothingToRead) {
            bad.report("The game data file has nothing to read in the field " + field + ". Has Atelier renamed it?");
        }
    }

    /** @param type a small record with the parts of the value that the reader needs */
    <T> Map<String, T> field(String name, Class<T> type) {
        Map<String, T> values = new HashMap<>();
        sql("SELECT path, value FROM derived_fields WHERE field = :field").param("field", name).query(Field.class).stream()
                .forEach(field -> bad.leaveOutIfBad(field.path, name, () -> Json.read(field.value, type))
                        .ifPresent(value -> values.put(field.path, value)));
        reportIf(values.isEmpty(), name);
        return values;
    }

    /** By the path of the record and the place in its value, such as {@code $.from[0].key}. */
    Map<String, Map<String, String>> links(String field) {
        List<Link> links = sql("SELECT path, place, to_path FROM derived_links WHERE field = :field").param("field", field).query(Link.class).list();
        reportIf(links.isEmpty(), field);
        return links.stream().collect(groupingBy(Link::path, toMap(Link::place, Link::toPath)));
    }
}
