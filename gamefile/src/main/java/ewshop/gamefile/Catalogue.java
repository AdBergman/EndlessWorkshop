package ewshop.gamefile;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import lombok.With;
import org.jspecify.annotations.Nullable;

/**
 * Decides what has a page, and what is also listed and searched. The export holds 30,000 records; most of them are the inside of the
 * game. Atelier marks them, and this is the one place that reads those marks.
 */
final class Catalogue {
    /**
     * A page: public, with a finished name, not from an archive and really used by the game. Listed: a player can also meet it or get it.
     * A rule of battle that never does anything is not listed. What a class gives is listed too, though the game prints it on no Unit.
     * A quest has its own title in questFlow; what has no questFlow is only a chapter of one. Every quest with a name has a page, so that old
     * links open. An event has one if it can come and opens a window; the game answers the others itself.
     */
    private static final String NAMED = """
            WITH named AS (
                SELECT path, category, key, kind, title, description FROM names
                WHERE visibility = 'public' AND kind NOT IN ('presentation', 'quest')
                  AND category NOT LIKE '%Archives%' AND category NOT LIKE 'Deprecated%'
                UNION ALL
                SELECT quest.path, quest.category, quest.key, 'quest', coalesce(texts.text, names.title), names.description
                FROM derived_fields quest
                LEFT JOIN texts ON texts.text_key = quest.value ->> '$.title' AND texts.ordinal = 0
                LEFT JOIN names ON names.path = quest.path
                WHERE quest.field = 'questFlow')
            SELECT named.*, lore.text AS lore, NOT EXISTS (
                SELECT 1 FROM derived_fields mark WHERE mark.path = named.path AND CASE mark.field
                    WHEN 'visibility' THEN mark.value ->> '$.notListed' AND named.path NOT IN (
                        SELECT to_path FROM edges WHERE from_category = 'UnitClass_BaseClass' AND json_pointer LIKE '/OwnAbilityReferences/%'
                            AND proof = 'proven' AND to_path IS NOT NULL)
                    WHEN 'sources' THEN mark.value ->> '$.state' = 'notFound'
                    WHEN 'councilorSources' THEN mark.value ->> '$.state' = 'notFound'
                    WHEN 'questStartReasons' THEN mark.value ->> '$.reachable' = 'no'
                    WHEN 'battleEffects' THEN (
                        SELECT min(coalesce(part.value ->> '$.never', effect.value ->> '$.never', 0))
                        FROM json_each(mark.value, '$.groups') part, json_each(part.value, '$.effects') effect)
                    WHEN 'skillUse' THEN mark.value ->> '$.usesPerBattle' IS NULL AND json_array_length(mark.value, '$.attackOf') = 0
                    END) AS listed
            FROM named
            JOIN derived_fields shown ON shown.path = named.path AND shown.field = 'displayText'
            LEFT JOIN texts lore ON lore.text_key = shown.value ->> '$.lore' AND lore.ordinal = 0 AND lore.unfinished = 0
            WHERE title IS NOT NULL AND NOT EXISTS (
                SELECT 1 FROM derived_fields mark WHERE mark.path = named.path AND CASE mark.field
                    WHEN 'visibility' THEN mark.value ->> '$.unfinished' LIKE '%"title"%'
                    WHEN 'eraEffect' THEN NOT mark.value ->> '$.used'
                    WHEN 'abilityParts' THEN NOT mark.value ->> '$.named'
                    WHEN 'narrativeEvent' THEN mark.value ->> '$.again' = 'never' OR mark.value ->> '$.opening' IS NULL
                        OR coalesce(mark.value ->> '$.trigger.onlyIf.never', 0)
                    END)
            """;

    /** The game splits some abilities. A part has a name of its own, but a list shows the ability it belongs to. */
    private static final String PARTS = """
            SELECT part.path AS part, whole.value ->> '$.path' AS whole
            FROM derived_fields part, json_each(part.value, '$.partOf') whole
            WHERE part.field = 'abilityParts'
            UNION
            SELECT to_path, from_path FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '%BattleSkillReference%'
            """;

    /** The game's own explanations of its words, which texts link to. */
    private static final String TERMS = """
            SELECT title.from_path AS path, title.from_category AS category, title.from_key AS key, 'term' AS kind,
                   name.text AS title, explanation.text AS description, NULL AS lore, 1 AS listed
            FROM edges title
            JOIN texts name ON name.text_key = title.to_key AND name.ordinal = 0 AND name.unfinished = 0
            LEFT JOIN edges description ON description.from_path = title.from_path AND description.proof = 'proven'
                AND description.json_pointer = '/references/RefIds/0/data/Description'
            LEFT JOIN texts explanation ON explanation.text_key = description.to_key AND explanation.ordinal = 0 AND explanation.unfinished = 0
            WHERE title.from_category IN ('StaticDataTooltipDefinition_Game', 'StaticDataTooltipDefinition_Battle')
              AND title.json_pointer = '/references/RefIds/0/data/Title' AND title.proof = 'proven'
            """;

    /** The game explains this word only in the window of a City: once to its owner, and once to everybody else. */
    private static final String FORTIFICATION = """
            SELECT 'texts/' || title.text_key AS path, 'texts' AS category, 'CityWindow_Fortification' AS key, 'term' AS kind, title.text AS title, (
                SELECT group_concat(text, char(10)) FROM (
                    SELECT text FROM texts WHERE ordinal = 0 AND unfinished = 0
                        AND text_key IN ('%CityWindow_Fortification_TooltipDescription', '%CityWindow_Fortification_TooltipOpponentDescription')
                    ORDER BY text_key)) AS description, NULL AS lore, 1 AS listed
            FROM texts title WHERE title.text_key = '%CityWindow_Fortification_TooltipTitle' AND title.ordinal = 0 AND title.unfinished = 0
            """;

    /** What people work as. The game explains it only in the window of a City, and calls the last one a category and no work. */
    private static final String VOCATIONS = """
            SELECT 'texts/' || title.text_key AS path, 'texts' AS category, substr(title.text_key, 2, length(title.text_key) - 6) AS key,
                   'term' AS kind, title.text AS title, explanation.text AS description, NULL AS lore, 1 AS listed
            FROM texts title
            JOIN texts explanation ON explanation.text_key = substr(title.text_key, 1, length(title.text_key) - 5) || 'Description'
                AND explanation.ordinal = 0 AND explanation.unfinished = 0
            WHERE title.text_key IN ('%PopulationCategory_01Title', '%PopulationCategory_02Title', '%PopulationCategory_03Title',
                '%PopulationCategory_HomelessTitle') AND title.ordinal = 0 AND title.unfinished = 0
            """;

    /** The export calls it "other", because no City builds it. It has three records of it, and this is the one that an army builds. */
    private static final String HAVEN = "District_HeroDen";

    /**
     * Something with a page. Its texts are still the game's own, with their markup.
     *
     * @param outOfDate   what the game says there and is not true any more. The description has other words then: {@link ByHand}
     * @param linesRepeat its lines only say again what the description says
     */
    record Entry(String path, Ref ref, @With boolean listed, @Nullable String description, @Nullable String lore, Optional<String> outOfDate,
                 boolean linesRepeat) {}

    private record Named(String path, String category, String key, String kind, String title, @Nullable String description,
                         @Nullable String lore, boolean listed) {}

    private record Part(String part, String whole) {}

    private final FactionPowerReader powers;
    private final Map<String, Entry> byPath = new LinkedHashMap<>();
    private final Map<String, Ref> byKey = new HashMap<>();

    Catalogue(Export export, RichText names) {
        powers = new FactionPowerReader(export);
        export.needs("visibility", "displayText", "recordKind", "questFlow", "narrativeEvent", "eraEffect", "abilityParts", "sources",
                "battleEffects", "councilorSources", "questStartReasons", "skillUse", "sameAction");
        for (String sql : List.of(NAMED, TERMS, FORTIFICATION, VOCATIONS)) {
            export.sql(sql).query(Named.class).stream().forEach(named -> kindOf(named).ifPresent(kind ->
                    names.plain(named.title).ifPresent(name -> add(named, new Ref(kind, named.key, name), export.bad()))));
        }
        byPath.replaceAll((path, entry) -> powers.isNotListed(path) ? entry.withListed(false) : entry);
        export.sql(PARTS).query(Part.class).stream().filter(this::isPartOfAnAbility)
                .forEach(part -> byPath.computeIfPresent(part.part, (_, entry) -> entry.withListed(false)));
    }

    /** The address of a page is its key, so there is one page for each. */
    private void add(Named named, Ref ref, BadRecords bad) {
        if (byKey.putIfAbsent(ref.key(), ref) != null) {
            bad.report(named.path + " has the key of another page, " + byKey.get(ref.key()));
            return;
        }
        ByHand.Said said = ByHand.sorted(ref.key(), named.description, named.lore);
        byPath.put(named.path, new Entry(named.path, ref, named.listed, said.rule().orElse(null), said.tale().orElse(null), said.outOfDate(),
                ByHand.beginsWithATale(ref.key(), named.description)));
    }

    Collection<Entry> all() {
        return byPath.values();
    }

    /** What a list of this kind shows. */
    List<Entry> listed(Kind kind) {
        return byPath.values().stream().filter(entry -> entry.listed && entry.ref.kind() == kind).toList();
    }

    /** For what a reader cannot do without. */
    Ref page(@Nullable String path) {
        return at(path).orElseThrow(() -> new IllegalStateException("names something without a page: " + path));
    }

    /**
     * What a list in a value names, in its order.
     *
     * @param links of the value, by place
     * @param place of one entry, such as {@code $.gear[%d]}
     */
    List<Ref> pages(Map<String, String> links, String place, int count) {
        return IntStream.range(0, count).mapToObj(index -> page(links.get(place.formatted(index)))).toList();
    }

    Optional<Ref> at(@Nullable String path) {
        return entryAt(path).map(Entry::ref);
    }

    Optional<Entry> entryAt(@Nullable String path) {
        return Optional.ofNullable(byPath.get(path));
    }

    Optional<Ref> listedAt(String path) {
        return Optional.ofNullable(byPath.get(path)).filter(Entry::listed).map(Entry::ref);
    }

    /** For what a reader cannot do without, such as the currency of a price. */
    Ref withKey(String key) {
        return Optional.ofNullable(byKey.get(key)).orElseThrow(() -> new IllegalStateException("There is no page for " + key));
    }

    Optional<String> pathOf(String key) {
        return byPath.values().stream().filter(entry -> entry.ref.key().equals(key)).map(Entry::path).findFirst();
    }

    Map<String, Ref> byKey() {
        return byKey;
    }

    FactionPowerReader powers() {
        return powers;
    }

    private boolean isPartOfAnAbility(Part part) {
        return !part.whole.equals(part.part) && at(part.whole).filter(whole -> whole.kind() == Kind.ABILITY).isPresent();
    }

    /** Three kinds have no word of their own in the export. Whatever else it calls "other" is the inside of the game. */
    private Optional<Kind> kindOf(Named named) {
        if (powers.isPower(named.path)) {
            return Optional.of(Kind.FACTION_ACTION);
        }
        if (named.key.equals(HAVEN)) {
            return Optional.of(Kind.DISTRICT);
        }
        return switch (named.category) {
            case "FactionDefinition" -> Optional.of(Kind.MAJOR_FACTION);
            case "UnitClass_BaseClass", "UnitClass_BaseClass_Hero" -> Optional.of(Kind.UNIT_CLASS);
            case "ExoticResourcesDefinition" -> Optional.of(Kind.RESOURCE);
            default -> Arrays.stream(Kind.values()).filter(kind -> kind.toString().equals(named.kind)).findFirst();
        };
    }
}
