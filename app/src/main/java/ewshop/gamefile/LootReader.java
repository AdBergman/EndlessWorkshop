package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;

import ewshop.domain.LootPlace;
import ewshop.domain.LootPlace.Where;
import ewshop.domain.Ref;
import ewshop.gamefile.SourceReader.LootTable;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads where the game gives loot. Many items name the same few tables, and each of them is one place here. */
final class LootReader {
    private static final String NAMES = """
            SELECT path, title FROM names
            WHERE title IS NOT NULL AND path IN (
                SELECT to_path FROM derived_links WHERE field = 'sources' AND place LIKE '$.from[%].foundIn[%].key'
                UNION SELECT to_path FROM derived_links WHERE field = 'fortress' AND place = '$.type')
            """;

    /** Some Curiosities name a table and are too small for anything in it. */
    private static final String CURIOSITIES = """
            SELECT held.to_path AS loot_table, names.title, curiosity.value ->> '$.comes' AS comes
            FROM derived_fields curiosity, json_each(curiosity.value, '$.holds') holds
            JOIN derived_links held ON held.path = curiosity.path AND held.field = 'curiosity' AND held.place = '$.holds[' || holds.key || '].table'
            JOIN names ON names.path = curiosity.path AND names.visibility = 'public' AND names.title IS NOT NULL
            WHERE curiosity.field = 'curiosity' AND holds.value ->> '$.most' > 0
            """;

    private record Name(String path, String title) {}

    /** @param comes always there; without it the whole place is left out, not only this Curiosity */
    private record Curiosity(String lootTable, String title, @Nullable String comes) {}

    private record Fortress(int dangerLevel) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final BadRecords bad;
    private final Map<String, String> names;
    private final Map<String, List<Curiosity>> curiosities;
    private final Map<String, Fortress> fortresses;
    private final Map<String, Map<String, String>> fortressLinks;

    LootReader(Export export, Catalogue catalogue, RichText texts) {
        export.needs("curiosity");
        this.catalogue = catalogue;
        this.texts = texts;
        bad = export.bad();
        names = export.sql(NAMES).query(Name.class).toMap(Name::path, Name::title);
        curiosities = export.sql(CURIOSITIES).query(Curiosity.class).stream().collect(groupingBy(Curiosity::lootTable));
        fortresses = export.field("fortress", Fortress.class);
        fortressLinks = export.links("fortress");
        bad.reportIfNone("name of a Fortress", fortressLinks.values().stream().filter(link -> names.containsKey(link.get("$.type"))));
    }

    /** By the path of the table. */
    SortedMap<String, LootPlace> places(Stream<LootTable> tables) {
        var places = new TreeMap<String, LootPlace>();
        tables.distinct().forEach(table ->
                bad.leaveOutIfBad(table.path(), "loot", () -> place(table)).ifPresent(place -> places.put(table.path(), place)));
        return places;
    }

    private LootPlace place(LootTable table) {
        String where = only(table.where().stream());
        return switch (where) {
            case "battle" -> new LootPlace(Where.BATTLE, Optional.empty(),
                    table.givers().stream().flatMap(path -> catalogue.at(path).stream()).sorted(Ref.BY_NAME).toList(),
                    plain(table.givers().stream().filter(path -> catalogue.at(path).isEmpty()).map(names::get)));
            case "fortress" -> new LootPlace(Where.FORTRESS,
                    Optional.of(only(table.givers().stream().map(path -> fortresses.get(path).dangerLevel))), List.of(),
                    plain(table.givers().stream().map(path -> names.get(fortressLinks.get(path).get("$.type")))));
            case "curiosity" -> curiosity(curiosities.get(table.path()));
            default -> throw new IllegalArgumentException("The site does not know the word " + where);
        };
    }

    private LootPlace curiosity(List<Curiosity> found) {
        Where where = found.stream().allMatch(one -> one.comes.equals("story")) ? Where.QUEST_CURIOSITY : Where.CURIOSITY;
        return new LootPlace(where, Optional.empty(), List.of(), plain(found.stream().map(Curiosity::title)));
    }

    private List<String> plain(Stream<String> titles) {
        return titles.filter(Objects::nonNull).flatMap(title -> texts.plain(title).stream()).distinct().sorted().toList();
    }

    private static <T> T only(Stream<T> all) {
        List<T> different = all.distinct().toList();
        if (different.size() != 1) {
            throw new IllegalStateException("is not one place: " + different);
        }
        return different.getFirst();
    }
}
