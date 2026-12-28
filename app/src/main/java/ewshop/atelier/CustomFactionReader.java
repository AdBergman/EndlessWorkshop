package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Technology;
import ewshop.core.Things;
import ewshop.core.faction.CustomFaction;
import ewshop.core.faction.CustomFaction.Affinity;
import ewshop.core.faction.CustomFaction.BattleAffinity;
import ewshop.core.faction.CustomFaction.Choice;
import ewshop.core.faction.CustomFaction.Group;
import ewshop.core.faction.CustomFaction.Populations;
import ewshop.core.faction.CustomFaction.Roster;
import ewshop.core.faction.CustomFaction.ShutOut;
import ewshop.core.faction.CustomFaction.Why;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what a player can put a faction together from. */
final class CustomFactionReader {
    private static final String POINTS = """
            SELECT json ->> '$.MaxPointAvailable' AS points FROM records
            WHERE category = 'CustomFactionSettingsDefinition' AND points IS NOT NULL
            """;

    private static final String AFFINITIES = """
            SELECT own.to_path AS path, own.from_key AS faction, affinity.json ->> '$.Cost' AS points, names.description AS text
            FROM edges own JOIN records affinity ON affinity.path = own.to_path LEFT JOIN names ON names.path = affinity.path
            WHERE own.from_category = 'FactionDefinition' AND own.proof = 'proven' AND own.json_pointer LIKE '/FactionAffinityReference/%'
                AND affinity.json ->> '$.IsAvailableForCustomFaction' AND points IS NOT NULL
            """;

    /** Those in the window where a player puts a faction together. Only a player whom the computer plays shows how it plays. */
    private static final String TRAITS = """
            SELECT shown.path, trait.json ->> '$.Cost' AS points, kind.key AS kind, title.text AS title,
                EXISTS (SELECT 1 FROM json_each(shown.value, '$.windows') window WHERE window.value = 'lobby') AS for_players
            FROM derived_fields shown JOIN records trait ON trait.path = shown.path
            JOIN records kind ON kind.category = 'FactionTraitCategory' AND kind.key = trait.json ->> '$.Category.serializableElementName'
            JOIN texts title ON title.text_key = kind.json ->> '$.RawTitle' AND title.ordinal = 0
            WHERE shown.field = 'traitWindows' AND points IS NOT NULL
                AND EXISTS (SELECT 1 FROM json_each(shown.value, '$.windows') window WHERE window.value = 'customFaction')
            ORDER BY kind.json ->> '$.SortPriority', kind.key, shown.path
            """;

    /** They have a place of their own in that window, and the export does not count it as a window of traits. */
    private static final String OTHER_PARTS = """
            SELECT path, json ->> '$.Cost' AS points FROM records
            WHERE category LIKE 'FactionTrait%' AND json ->> '$.Category.serializableElementName' = :kind
                AND json ->> '$.IsAvailableForCustomFaction' AND points IS NOT NULL
            ORDER BY path
            """;
    private static final String ROSTER = "FactionTraitCategory_Units";
    private static final String BATTLE_AFFINITY = "FactionTraitCategory_BattleAffinity";

    /**
     * What a trait or an affinity says about others. Two that cannot go together mostly name each other. And a trait for custom factions can
     * stand for one of a faction of the game, which it gives.
     */
    private static final String NAMED = """
            SELECT DISTINCT from_path AS path, substr(json_pointer, 2, instr(substr(json_pointer, 2), '/') - 1) AS place, to_path AS other
            FROM edges WHERE proof = 'proven' AND to_path IS NOT NULL AND (json_pointer LIKE '/ForbiddenFactionTrait/%'
                OR json_pointer LIKE '/BoundFactionTrait/%' OR json_pointer LIKE '/MandatoryFactionAffinity/%')
            UNION SELECT path, field, to_path FROM derived_links
                WHERE field = 'gives' AND path LIKE 'FactionTrait%' AND to_category LIKE 'FactionTrait%'
            """;
    private static final String FORBIDS = "ForbiddenFactionTrait";
    private static final String BRINGS = "BoundFactionTrait";
    private static final String ONLY_WITH = "MandatoryFactionAffinity";
    private static final String GIVES = "gives";

    private static final String POPULATIONS = """
            SELECT count(*) AS count, coalesce(max(json ->> '$.CustomFactionCost'), 0) AS points FROM records
            WHERE category LIKE 'Population%Definition' AND json ->> '$.IsAvailableForCustomFaction'
            """;

    private static final String NO_QUESTS = """
            SELECT text FROM texts WHERE text_key = '%FactionQuestAreNotAvailableForCustomFaction' AND ordinal = 0 AND unfinished = 0
            """;

    private record AffinityRow(String path, String faction, int points, @Nullable String text) {}

    /** @param kind the game's key of the group */
    private record TraitRow(String path, int points, String kind, String title, boolean forPlayers) {}

    private record Part(String path, int points) {}

    private record Named(String path, String place, String other) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final EffectReader effects;
    private final TraitReader traits;
    private final Map<String, List<Named>> named;
    private final List<AffinityRow> affinities;
    private final List<TraitRow> rows;

    CustomFactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, EffectReader effects, TraitReader traits) {
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.effects = effects;
        this.traits = traits;
        List<Named> all = export.sql(NAMED).query(Named.class).list();
        List.of(FORBIDS, BRINGS, ONLY_WITH).forEach(place ->
                export.bad().reportIfNone("trait or affinity with a " + place, all.stream().filter(one -> one.place.equals(place))));
        named = all.stream().collect(groupingBy(Named::path));
        affinities = export.sql(AFFINITIES).query(AffinityRow.class).stream().filter(row -> factions.major().contains(row.faction)).toList();
        export.bad().reportIfNone("affinity for a custom faction", affinities.stream());
        rows = export.sql(TRAITS).query(TraitRow.class).stream().filter(row -> catalogue.at(row.path).isPresent()).toList();
        export.bad().reportIfNone("trait for a custom faction", rows.stream());
    }

    CustomFaction read(Things things, List<Technology> technologies) {
        List<Integer> points = export.sql(POINTS).query(Integer.class).list();
        export.bad().reportIfNone("number of points for a custom faction", points.stream());
        return new CustomFaction(points.stream().findFirst().orElse(0), allAffinities(), rosters(), battleAffinities(things),
                export.sql(POPULATIONS).query(Populations.class).single(),
                export.sql(NO_QUESTS).query(String.class).optional().flatMap(texts::read), groups(things, technologies),
                rows.stream().filter(row -> !row.forPlayers).map(row -> catalogue.page(row.path)).sorted(Ref.BY_NAME).toList());
    }

    private List<Affinity> allAffinities() {
        return affinities.stream().map(row -> new Affinity(catalogue.withKey(row.faction), row.points,
                        // The game goes on with how to play the faction, which stands on its page.
                        Optional.ofNullable(row.text).flatMap(text -> text.lines().findFirst()).flatMap(texts::read),
                        others(row.path, BRINGS).flatMap(trait -> catalogue.at(trait).stream()).toList()))
                .sorted(comparing(Affinity::faction, Ref.BY_NAME)).toList();
    }

    private List<Roster> rosters() {
        return parts(ROSTER).flatMap(part -> withIt(part.path).stream().limit(1)
                        .map(faction -> new Roster(catalogue.page(part.path), faction, part.points, only(part.path),
                                without(part.path).map(affinity -> catalogue.withKey(affinity.faction)).toList())))
                .sorted(comparing(Roster::faction, Ref.BY_NAME)).toList();
    }

    private List<BattleAffinity> battleAffinities(Things things) {
        return parts(BATTLE_AFFINITY)
                .map(part -> new BattleAffinity(traits.read(part.path, things), withIt(part.path).stream().findFirst(), part.points))
                .sorted(comparing((BattleAffinity one) -> one.faction().isEmpty())
                        .thenComparing(one -> one.faction().orElse(one.trait().ref()), Ref.BY_NAME))
                .toList();
    }

    private Stream<Part> parts(String kind) {
        List<Part> all = export.sql(OTHER_PARTS).param("kind", kind).query(Part.class).stream()
                .filter(part -> catalogue.at(part.path).isPresent()).toList();
        export.bad().reportIfNone("part of a custom faction of the kind " + kind, all.stream());
        return all.stream();
    }

    private List<Group> groups(Things things, List<Technology> technologies) {
        Map<String, List<TraitRow>> byKind = rows.stream().filter(TraitRow::forPlayers)
                .collect(groupingBy(TraitRow::kind, LinkedHashMap::new, toList()));
        List<Group> all = byKind.values().stream().map(group -> new Group(group.getFirst().title, factionOf(group.getFirst().title),
                group.stream().flatMap(row -> choice(row, things, technologies).stream())
                        .sorted(comparing(choice -> choice.trait().ref(), Ref.BY_NAME)).toList())).toList();
        return Stream.concat(all.stream().filter(group -> group.faction().isEmpty()), all.stream().filter(group -> group.faction().isPresent())
                .sorted(comparing(group -> group.faction().orElseThrow(), Ref.BY_NAME))).toList();
    }

    /** The game calls such a group "Affinity - Last Lords", and one of them it writes with another capital letter. */
    private Optional<Ref> factionOf(String title) {
        return affinities.stream().map(row -> catalogue.withKey(row.faction))
                .filter(faction -> title.toLowerCase().endsWith(" " + faction.name().toLowerCase())).findFirst();
    }

    private Optional<Choice> choice(TraitRow row, Things things, List<Technology> technologies) {
        return export.bad().leaveOutIfBad(row.path, "trait for a custom faction", () -> new Choice(traits.read(row.path, things), row.points,
                withIt(row.path), notWith(row.path), shutOut(row.path, technologies), only(row.path), traits.closes(row.path)));
    }

    /** Some name one that no player can choose. */
    private List<Ref> notWith(String trait) {
        return rows.stream().filter(row -> forbidden(trait).anyMatch(row.path::equals)).map(row -> catalogue.page(row.path))
                .sorted(Ref.BY_NAME).toList();
    }

    private List<ShutOut> shutOut(String trait, List<Technology> technologies) {
        List<Ref> gives = effects.given(trait).stream().flatMap(gift -> catalogue.at(gift.target()).stream())
                .filter(gift -> gift.kind() == Kind.TECHNOLOGY).toList();
        return without(trait).map(affinity -> shutOut(affinity, trait, gives, technologies)).toList();
    }

    private ShutOut shutOut(AffinityRow affinity, String trait, List<Ref> gives, List<Technology> technologies) {
        Ref faction = catalogue.withKey(affinity.faction);
        if (others(affinity.path, BRINGS).anyMatch(brought -> theSame(trait).contains(brought))) {
            return new ShutOut(faction, Why.ALREADY_YOURS, Optional.empty());
        }
        if (gives.isEmpty()) {
            return new ShutOut(faction, Why.FORBIDDEN, Optional.empty());
        }
        // Several factions have a technology of the same name each, and some of them later than the others.
        Optional<Integer> era = technologies.stream().filter(one -> gives.stream().anyMatch(gift -> gift.name().equals(one.ref().name())))
                .filter(one -> one.isFor(affinity.faction)).flatMap(one -> one.era().stream()).min(Integer::compare);
        return new ShutOut(faction, era.isPresent() ? Why.LATER : Why.NEVER, era);
    }

    /** With the one that it stands for. */
    private List<String> theSame(String trait) {
        return Stream.concat(Stream.of(trait), others(trait, GIVES)).toList();
    }

    /** The factions that begin with it. */
    private List<Ref> withIt(String trait) {
        return theSame(trait).stream().flatMap(one -> factions.withTrait(one).stream()).filter(factions.major()::contains).distinct()
                .map(catalogue::withKey).sorted(Ref.BY_NAME).toList();
    }

    private Stream<String> others(String path, String place) {
        return named.getOrDefault(path, List.of()).stream().filter(one -> one.place.equals(place)).map(Named::other);
    }

    /** From both sides, in case only one of them says it. */
    private Stream<String> forbidden(String path) {
        return Stream.concat(others(path, FORBIDS), named.values().stream().flatMap(List::stream)
                .filter(one -> one.place.equals(FORBIDS) && one.other.equals(path)).map(Named::path)).distinct();
    }

    /** The affinities that cannot go with it, by the name of their faction. */
    private Stream<AffinityRow> without(String path) {
        return affinities.stream().filter(affinity -> forbidden(path).anyMatch(affinity.path::equals))
                .sorted(comparing(affinity -> catalogue.withKey(affinity.faction), Ref.BY_NAME));
    }

    private List<Ref> only(String path) {
        return affinities.stream().filter(affinity -> others(path, ONLY_WITH).anyMatch(affinity.path::equals))
                .map(row -> catalogue.withKey(row.faction)).toList();
    }
}
