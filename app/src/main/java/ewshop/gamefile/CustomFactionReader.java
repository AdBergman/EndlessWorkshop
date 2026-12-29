package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Building;
import ewshop.domain.Cities;
import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Technologies;
import ewshop.domain.Technology;
import ewshop.domain.Things;
import ewshop.domain.faction.CustomFaction;
import ewshop.domain.faction.CustomFaction.Affinity;
import ewshop.domain.faction.CustomFaction.BattleAffinity;
import ewshop.domain.faction.CustomFaction.Brings;
import ewshop.domain.faction.CustomFaction.Choice;
import ewshop.domain.faction.CustomFaction.Closed;
import ewshop.domain.faction.CustomFaction.Group;
import ewshop.domain.faction.CustomFaction.Leader;
import ewshop.domain.faction.CustomFaction.OnlySaid;
import ewshop.domain.faction.CustomFaction.People;
import ewshop.domain.faction.CustomFaction.Roster;
import ewshop.domain.faction.CustomFaction.ShutOut;
import ewshop.domain.faction.CustomFaction.Why;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MajorFaction.Trait;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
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

    private static final String PEOPLES = """
            SELECT people.path, people.json ->> '$.CustomFactionCost' AS points, own.from_path AS faction
            FROM records people LEFT JOIN edges own ON own.to_path = people.path AND own.proof = 'proven' AND own.json_pointer LIKE '/Population/%'
                AND own.from_category IN ('FactionDefinition', 'MinorFactionDefinition')
            WHERE people.category LIKE 'Population%Definition' AND people.json ->> '$.IsAvailableForCustomFaction' AND points IS NOT NULL
            GROUP BY people.path
            """;

    private static final String LEADERS = """
            SELECT leader.path, own.from_path AS affinity
            FROM records leader LEFT JOIN edges own ON own.to_path = leader.path AND own.proof = 'proven'
                AND own.json_pointer LIKE '/LeaderDefinition/%'
            WHERE leader.category = 'LeaderDefinition' AND leader.json ->> '$.IsAvailableForCustomFaction'
            GROUP BY leader.path
            """;

    private static final String NO_QUESTS = """
            SELECT text FROM texts WHERE text_key = '%FactionQuestAreNotAvailableForCustomFaction' AND ordinal = 0 AND unfinished = 0
            """;

    /** Beside technologies and buildings. */
    private static final Set<Kind> OPENED_TOO = Set.of(Kind.UNIT, Kind.TREATY, Kind.CONSTRUCTION_ACTION, Kind.FACTION_ACTION, Kind.ERA_EFFECT);

    /**
     * By faction, looked up by hand. The game's sentence belongs to a flag that the Necrophage have too, without a free Unit or Population.
     * RealCustomFactionTest says so when the file changes.
     */
    private static final Map<String, String> REMARKS = Map.of("Faction_AlternateNecrophage", """
            In the file the free Unit comes from <a=FactionTrait_AlternateNecrophage_Trait02>Fight or Die</a> and the free Population from \
            <a=FactionTrait_AlternateNecrophage_Trait03>Sterile</a>.""");

    private static final Pattern SAYS_THAT_IT_CLOSES = Pattern.compile("Unable to build (.+)");

    private record AffinityRow(String path, String faction, int points, @Nullable String text) {}

    /** @param kind the game's key of the group */
    private record TraitRow(String path, int points, String kind, String title, boolean forPlayers) {}

    private record Part(String path, int points) {}

    private record PeopleRow(String path, int points, @Nullable String faction) {}

    private record LeaderRow(String path, @Nullable String affinity) {}

    private record Named(String path, String place, String other) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final EffectReader effects;
    private final TraitReader traits;
    private final NamesWithoutPage names;
    private final Map<String, List<Named>> named;
    private final List<AffinityRow> affinities;
    private final List<TraitRow> rows;

    CustomFactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, EffectReader effects, TraitReader traits,
                        NamesWithoutPage names) {
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.effects = effects;
        this.traits = traits;
        this.names = names;
        List<Named> all = export.sql(NAMED).query(Named.class).list();
        List.of(FORBIDS, BRINGS, ONLY_WITH).forEach(place ->
                export.bad().reportIfNone("trait or affinity with a " + place, all.stream().filter(one -> one.place.equals(place))));
        named = all.stream().collect(groupingBy(Named::path));
        affinities = export.sql(AFFINITIES).query(AffinityRow.class).stream().filter(row -> factions.major().contains(row.faction)).toList();
        export.bad().reportIfNone("affinity for a custom faction", affinities.stream());
        rows = export.sql(TRAITS).query(TraitRow.class).stream().filter(row -> catalogue.at(row.path).isPresent()).toList();
        export.bad().reportIfNone("trait for a custom faction", rows.stream());
    }

    CustomFaction read(Things things, Technologies all, Cities cities, List<MajorFaction> majorFactions) {
        List<Technology> technologies = all.technologies();
        List<Integer> points = export.sql(POINTS).query(Integer.class).list();
        export.bad().reportIfNone("number of points for a custom faction", points.stream());
        return new CustomFaction(points.stream().findFirst().orElse(0), allAffinities(all, cities, majorFactions), rosters(),
                battleAffinities(things),
                peoples(things), leaders(), export.sql(NO_QUESTS).query(String.class).optional().flatMap(texts::read), groups(things, technologies),
                rows.stream().filter(row -> !row.forPlayers).map(row -> catalogue.page(row.path)).sorted(Ref.BY_NAME).toList());
    }

    private List<Affinity> allAffinities(Technologies technologies, Cities cities, List<MajorFaction> majorFactions) {
        List<Ref> known = Stream.of(technologies.technologies().stream().map(Technology::ref), cities.buildings().stream().map(Building::ref),
                OPENED_TOO.stream().flatMap(kind -> catalogue.listed(kind).stream()).map(Catalogue.Entry::ref)).flatMap(all -> all).toList();
        var gates = new AffinityGates(export, catalogue, factions, traits, known,
                trait -> rows.stream().filter(row -> theSame(row.path).contains(trait)).findFirst().map(row -> catalogue.page(row.path)));
        var losses = new LossReader(export, catalogue, technologies.eras());
        Map<String, List<Ref>> byGauge = majorFactions.stream().collect(toMap(faction -> faction.ref().key(), faction -> faction.gauges().stream()
                .flatMap(gauge -> gauge.steps().stream()).flatMap(step -> step.opens().stream()).toList()));
        return affinities.stream().map(row -> affinity(row, gates, losses, byGauge.getOrDefault(row.faction, List.of())))
                .sorted(comparing(Affinity::faction, Ref.BY_NAME)).toList();
    }

    /** @param byGauge what the steps of its gauges open: those hang on the affinity */
    private Affinity affinity(AffinityRow row, AffinityGates gates, LossReader losses, List<Ref> byGauge) {
        List<String> brings = others(row.path, BRINGS).toList();
        AffinityGates.Gates gate = gates.of(row.faction, Stream.concat(Stream.of(row.path), brings.stream()).toList());
        // The game goes on with how to play the faction, which stands on its page.
        return new Affinity(catalogue.withKey(row.faction), row.points,
                Optional.ofNullable(row.text).flatMap(text -> text.lines().findFirst()).flatMap(texts::read), traits.whatAnAffinityDoes(row.path),
                brings.stream().flatMap(trait -> catalogue.at(trait).stream()).toList(),
                Stream.concat(gate.opens().stream(), byGauge.stream()).distinct().sorted(comparing(Ref::kind).thenComparing(Ref.BY_NAME)).toList(),
                losses.read(gate), texts.read(REMARKS.get(row.faction)));
    }

    private List<Roster> rosters() {
        return parts(ROSTER).flatMap(part -> withIt(part.path).stream().limit(1)
                        .map(faction -> new Roster(catalogue.page(part.path), faction, part.points, only(part.path),
                                without(part.path).map(affinity -> catalogue.withKey(affinity.faction)).toList())))
                .sorted(comparing(Roster::faction, Ref.BY_NAME)).toList();
    }

    private List<BattleAffinity> battleAffinities(Things things) {
        return parts(BATTLE_AFFINITY)
                .flatMap(part -> export.bad().leaveOutIfBad(part.path, "battle affinity", () ->
                        new BattleAffinity(traits.read(part.path, things), withIt(part.path).stream().findFirst(), part.points)).stream())
                .sorted(comparing((BattleAffinity one) -> one.faction().isEmpty())
                        .thenComparing(one -> one.faction().orElse(one.trait().ref()), Ref.BY_NAME))
                .toList();
    }

    private List<People> peoples(Things things) {
        List<People> all = export.sql(PEOPLES).query(PeopleRow.class).stream().flatMap(row -> catalogue.at(row.path).stream()
                        .flatMap(ref -> things.find(ref.key()).stream())
                        .map(thing -> new People(thing.ref(), Optional.ofNullable(row.faction).flatMap(catalogue::at), row.points, thing.effects())))
                .sorted(comparing((People one) -> one.faction().filter(faction -> faction.kind() == Kind.MAJOR_FACTION).isEmpty())
                        .thenComparing(People::ref, Ref.BY_NAME))
                .toList();
        export.bad().reportIfNone("Population for a custom faction", all.stream());
        return all;
    }

    private List<Leader> leaders() {
        List<Leader> all = export.sql(LEADERS).query(LeaderRow.class).stream().flatMap(row -> names.find(row.path).stream()
                        .map(name -> new Leader(name, affinities.stream().filter(one -> one.path.equals(row.affinity)).findFirst()
                                .map(one -> catalogue.withKey(one.faction)))))
                .sorted(comparing(Leader::name)).toList();
        export.bad().reportIfNone("Leader for a custom faction", all.stream());
        return all;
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
        return export.bad().leaveOutIfBad(row.path, "trait for a custom faction", () -> {
            Trait trait = traits.read(row.path, things);
            List<Ref> closes = traits.closes(row.path);
            List<OnlySaid> onlySaid = trait.effects().stream().flatMap(line -> onlySaid(line, closes).stream()).toList();
            List<EffectLine> does = trait.effects().stream()
                    .filter(line -> onlySaid.stream().noneMatch(said -> said.words().equals(line.words()))).toList();
            List<Ref> begin = withIt(row.path);
            return new Choice(new Trait(trait.ref(), trait.text(), does, trait.gives(), trait.statuses()), row.points, begin, notWith(row.path),
                    shutOut(row.path, technologies), only(row.path), closes.stream().map(thing -> closed(thing, begin)).toList(), onlySaid,
                    broughtBy(trait, technologies));
        });
    }

    private Closed closed(Ref thing, List<Ref> beginWithTheTrait) {
        List<String> havers = pathsOf(thing.kind(), thing.name()).flatMap(path -> factions.openTo(path).stream()).distinct().toList();
        // Those that begin with this trait lack the thing because of the trait.
        long others = factions.major().size() - beginWithTheTrait.size() - havers.size();
        return new Closed(thing, others > havers.size() ? havers.stream().map(catalogue::withKey).sorted(Ref.BY_NAME).toList() : List.of());
    }

    /** "Unable to build Forum" hangs on an effect that changes nothing. The affinity of the faction that begins with the trait closes it. */
    private Optional<OnlySaid> onlySaid(EffectLine line, List<Ref> closes) {
        Matcher said = SAYS_THAT_IT_CLOSES.matcher(line.words());
        if (!said.matches() || closes.stream().anyMatch(thing -> thing.name().equals(said.group(1)))) {
            return Optional.empty();
        }
        List<List<String>> without = pathsOf(Kind.DISTRICT, said.group(1)).map(factions::closedTo).toList();
        List<Ref> closedFor = affinities.stream().map(AffinityRow::faction)
                .filter(faction -> !without.isEmpty() && without.stream().allMatch(some -> some.contains(faction)))
                .map(catalogue::withKey).sorted(Ref.BY_NAME).toList();
        return closedFor.isEmpty() ? Optional.empty() : Optional.of(new OnlySaid(line.words(), closedFor));
    }

    private Stream<String> pathsOf(Kind kind, String name) {
        return catalogue.listed(kind).stream().filter(entry -> entry.ref().name().equals(name)).map(Catalogue.Entry::path);
    }

    /** Most lines of such a trait say what its technology brings. "Unlocks Technology: Civil Order" does not. */
    private static Optional<Brings> broughtBy(Trait trait, List<Technology> technologies) {
        return technologies.stream().filter(technology -> trait.gives().contains(technology.ref())).map(technology -> new Brings(
                        technology.unlocks().stream().flatMap(unlock -> unlock.thing().stream()).filter(thing -> trait.effects().stream()
                                .noneMatch(line -> line.words().endsWith(": " + thing.name()))).toList(),
                        technology.effects().stream().filter(effect -> !LineComparison.isSaid(effect, trait.effects())).toList()))
                .filter(brings -> !brings.unlocks().isEmpty() || !brings.effects().isEmpty()).findFirst();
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
        // The game has the technology that a trait gives once more for those who research it, and some factions have another with this name.
        Optional<Technology> researched = technologies.stream().filter(one -> one.isFor(affinity.faction) && one.era().isPresent())
                .filter(one -> gives.stream().anyMatch(gift -> gift.name().equals(one.ref().name())))
                .min(comparing(one -> one.era().orElseThrow()));
        Why why = researched.map(one -> one.onlyFor().equals(List.of(faction)) ? Why.OWN_VERSION : Why.LATER).orElse(Why.NEVER);
        return new ShutOut(faction, why, researched.flatMap(Technology::era));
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
