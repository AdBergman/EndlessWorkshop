package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;

import ewshop.domain.OldBuilding;
import java.util.List;
import java.util.Map;

/** Reads everything that was a building or a resource in the old Codex: also what no player gets, and every level by itself. */
final class OldBuildingReader {
    /** The higher Havens have no kind of their own, but stand among the Districts. */
    private static final String BUILDINGS = """
            SELECT path, key, kind IN ('district', 'other') AS is_district, title FROM names
            WHERE title IS NOT NULL AND (kind IN ('district', 'extractor', 'improvement', 'resource')
                OR kind = 'other' AND category IN (SELECT category FROM names WHERE kind = 'district'))
            """;

    private record Row(String path, String key, boolean isDistrict, String title) {}

    private final Export export;
    private final RichText texts;
    private final Levels levels;

    OldBuildingReader(Export export, RichText texts, Levels levels) {
        this.export = export;
        this.texts = texts;
        this.levels = levels;
    }

    List<OldBuilding> read() {
        List<Row> rows = export.sql(BUILDINGS).query(Row.class).list();
        Map<String, String> keys = rows.stream().collect(toMap(Row::path, Row::key));
        return rows.stream().flatMap(row -> texts.plain(row.title).stream()
                .map(name -> new OldBuilding(row.key, row.isDistrict, name, keys.getOrDefault(levels.first(row.path), row.key)))).toList();
    }
}
