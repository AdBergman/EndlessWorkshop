package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import java.util.Collection;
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

    private record Broken(String path, String field) {}

    /** Of what a faction looks like on the map even the game's own files are no JSON. The site does not read those. */
    private static final String BROKEN_RECORDS = """
            SELECT path, 'record' AS field FROM records WHERE NOT json_valid(json) AND category NOT LIKE '%VisualAffinity%'
            """;

    Query sql(String sql) {
        return new Query(database.sql(sql), bad);
    }

    /**
     * SQLite stops a whole query at the first value that is no JSON. So no query gets to see such a value, and its record is left out. The
     * file's own view {@code names} reads the values too, so it is made again on top of what is left.
     */
    void hideWhatIsNoJson() {
        if (reportBroken("SELECT path, field FROM derived_fields WHERE NOT json_valid(value)")) {
            database.sql("CREATE TEMP VIEW derived_fields AS SELECT path, category, key, field, CASE WHEN json_valid(value) THEN value END AS value "
                    + "FROM main.derived_fields").update();
            database.sql(database.sql("SELECT replace(sql, 'CREATE VIEW', 'CREATE TEMP VIEW') FROM main.sqlite_master WHERE name = 'names'")
                    .query(String.class).single()).update();
        }
        if (reportBroken(BROKEN_RECORDS)) { // else the file's own table, which is faster
            database.sql("CREATE TEMP VIEW records AS SELECT path, category, key, asset_type, CASE WHEN json_valid(json) THEN json END AS json "
                    + "FROM main.records").update();
        }
    }

    /** @return whether there are any */
    private boolean reportBroken(String whatIsNoJson) {
        List<Broken> broken = database.sql(whatIsNoJson).query(Broken.class).list();
        broken.forEach(one -> bad.leaveOutIfBad(one.path, one.field, () -> {
            throw new IllegalStateException("is no JSON");
        }));
        return !broken.isEmpty();
    }

    /** For fields that a reader joins in its own SQL. */
    void needs(String... fields) {
        Set<String> there = Set.copyOf(sql("SELECT DISTINCT field FROM derived_fields").query(String.class).list());
        for (String field : fields) {
            reportIf(!there.contains(field), field);
        }
    }

    /** These words are Atelier's, and a reader looks for them. If Atelier says it in others, much is read wrongly, and nothing else would tell. */
    void reportLost(Collection<String> words, String... fields) {
        words.stream().filter(one -> !says(one, List.of(fields))).forEach(one -> bad.report("The game data file says nowhere in "
                + String.join(" or ", fields) + ": " + one.strip() + ". Has Atelier other words for it?"));
    }

    private boolean says(String words, List<String> fields) {
        return sql("SELECT 1 FROM derived_fields WHERE field IN (:fields) AND instr(value, :words) LIMIT 1").param("fields", fields)
                .param("words", words.replace("\"", "\\\"")).query(Integer.class).optional().isPresent();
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
