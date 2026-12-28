package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.partitioningBy;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Building;
import ewshop.core.Cities;
import ewshop.core.EffectLine;
import ewshop.core.EffectLine.Amount;
import ewshop.core.Heroes;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Source.Way;
import ewshop.core.Technologies;
import ewshop.core.Technology;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Units;
import ewshop.core.faction.BuildingRow;
import ewshop.core.faction.HeroRow;
import ewshop.core.faction.FactionAction;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MajorFaction.CannotHave;
import ewshop.core.faction.MajorFaction.Card;
import ewshop.core.faction.MajorFaction.Explained;
import ewshop.core.faction.MajorFaction.Gauge;
import ewshop.core.faction.MajorFaction.PriceRule;
import ewshop.core.faction.MajorFaction.Seat;
import ewshop.core.faction.MajorFaction.Status;
import ewshop.core.faction.MajorFaction.Trait;
import ewshop.core.faction.MajorFaction.Version;
import ewshop.core.faction.Population;
import ewshop.core.faction.Stance.Form;
import ewshop.core.faction.TechnologyRow;
import ewshop.core.faction.UnitRow;
import ewshop.core.faction.UnitsCompared;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** Puts together the factions that a player can choose. */
final class MajorFactionReader {
    private static final String HEADS = """
            SELECT faction.path AS faction, head.json_pointer AS place, texts.text
            FROM derived_fields faction
            JOIN edges head ON head.from_path = faction.value ->> '$.mapper' AND head.proof = 'proven'
            JOIN texts ON texts.text_key = head.to_key AND texts.ordinal = 0 AND texts.unfinished = 0
            WHERE faction.field = 'displayText' AND faction.category = 'FactionDefinition'
            """;

    private static final String LEADERS = """
            SELECT from_path AS affinity, to_path AS leader FROM edges
            WHERE to_category = 'LeaderDefinition' AND json_pointer LIKE '/LeaderDefinition/%' AND proof = 'proven'
            """;

    private static final String VERSIONS = """
            SELECT from_path AS original, to_path AS version FROM edges
            WHERE from_category = 'FactionDefinition' AND json_pointer LIKE '/ChildAlternateFactionReference/%'
              AND proof = 'proven' AND to_path IS NOT NULL
            """;

    /** A line of a trait can name something by its tooltip, a status for example. */
    private static final String STATUSES = """
            WITH tooltip AS MATERIALIZED (
                SELECT path, value ->> '$.mapper' AS mapper FROM derived_fields WHERE field = 'displayText')
            SELECT trait.path AS trait, status.path AS status
            FROM edges named JOIN tooltip trait ON trait.mapper = named.from_path JOIN tooltip status ON status.mapper = named.to_path
            WHERE named.from_category LIKE 'FactionTrait%' AND named.json_pointer LIKE '/LocalizationLines/%/UIMapperReference/%'
              AND named.proof = 'proven' ORDER BY named.id
            """;

    private static final String STARTING_ARMY = "SimulationEventEffect_AddUnitsToStartingArmy";
    /** The game's own window of an empire. */
    private static final String SHOWN = "empire";
    private static final Pattern NUMBERS = Pattern.compile("^[+-] ?|\\d+(\\.\\d+)?");
    private static final Pattern SIGN = Pattern.compile("^[+-] ?");
    private static final Set<Kind> GIFTS = Set.of(Kind.TECHNOLOGY, Kind.UNIT, Kind.HERO, Kind.DISTRICT, Kind.IMPROVEMENT, Kind.EQUIPMENT);

    private record Head(String faction, String place, String text) {}

    private record LeaderOf(String affinity, String leader) {}

    private record VersionOf(String original, String version) {}

    private record NamedStatus(String trait, String status) {}

    private record Windows(List<String> windows) {}

    /** What the computer does with it stands there only for its developers. That a trait has it at all is what counts. */
    private record Character(String archetype) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final EffectReader effects;
    private final NamesWithoutPage names;
    private final FactionSystemReader systems;
    private final FactionActionReader actions;
    private final StanceReader stances;
    private final PopulationReader populations;
    private final StoryReader stories;
    private final BadRecords bad;
    private final Map<String, Map<String, String>> heads;
    private final Map<String, String> leaders;
    private final List<VersionOf> versions;
    private final Map<String, Windows> windows;
    private final Set<String> characters;
    private final List<NamedStatus> statuses;

    MajorFactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, EffectReader effects,
                       NamesWithoutPage names, FactionSystemReader systems, FactionActionReader actions, StanceReader stances,
                       PopulationReader populations, StoryReader stories) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.effects = effects;
        this.names = names;
        this.systems = systems;
        this.actions = actions;
        this.stances = stances;
        this.populations = populations;
        this.stories = stories;
        bad = export.bad();
        heads = export.sql(HEADS).query(Head.class).stream()
                .collect(groupingBy(Head::faction, toMap(Head::place, Head::text, (first, _) -> first)));
        leaders = export.sql(LEADERS).query(LeaderOf.class).stream().collect(toMap(LeaderOf::affinity, LeaderOf::leader, (first, _) -> first));
        versions = export.sql(VERSIONS).query(VersionOf.class).list();
        windows = export.field("traitWindows", Windows.class);
        characters = export.field("aiCharacter", Character.class).keySet();
        statuses = export.sql(STATUSES).query(NamedStatus.class).list();
    }

    List<MajorFaction> read(Things things, Units units, Heroes heroes, Technologies technologies, Cities cities) {
        List<MajorFaction> read = catalogue.listed(Kind.MAJOR_FACTION).stream().sorted(Comparator.comparing(Catalogue.Entry::ref, Ref.BY_NAME))
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "faction",
                        () -> faction(entry, things, units, heroes, technologies, cities)).stream())
                .toList();
        reportWhatNoneHas(read);
        return read;
    }

    /** Not every faction has all of this. If none has it, the file says it in a new way. */
    private void reportWhatNoneHas(List<MajorFaction> read) {
        List<Trait> traits = read.stream().flatMap(faction -> faction.traits().stream()).toList();
        bad.reportIfNone("trait that a faction shows", read.stream().flatMap(faction -> shownOf(faction.ref())));
        List<String> affinities = read.stream().map(faction -> factions.traitsOf(faction.ref().key()).getFirst()).toList();
        bad.reportIfNone("effect of the affinity of a faction", affinities.stream().flatMap(affinity -> effects.appliedByTrait(affinity).stream()));
        bad.reportIfNone("sentence about the affinity of a faction", affinities.stream().flatMap(affinity -> effects.saidOfTrait(affinity).stream()));
        bad.reportIfNone("status that a trait names", traits.stream().flatMap(trait -> trait.statuses().stream()));
        bad.reportIfNone("trait of a faction that gives something", traits.stream().flatMap(trait -> trait.gives().stream()));
        bad.reportIfNone("unit that a faction begins with", read.stream().flatMap(faction -> faction.startsWith().stream()));
        bad.reportIfNone("character for the computer", read.stream().flatMap(faction -> faction.playedByTheComputer().stream()));
        bad.reportIfNone("word that belongs to one faction", read.stream().flatMap(faction -> faction.terms().stream()));
        bad.reportIfNone("version of a faction", read.stream().flatMap(faction -> faction.versions().stream()));
        List<FactionAction> actions = read.stream().flatMap(faction -> faction.actions().stream()).toList();
        bad.reportIfNone("action of a faction", actions.stream());
        bad.reportIfNone("sentence about how a project is paid", read.stream().flatMap(faction -> faction.howProjectsArePaid().stream()));
        bad.reportIfNone("action with a price that rises, in numbers", actions.stream().flatMap(action -> action.costs().stream())
                .flatMap(price -> price.rises().stream()));
        for (FactionAction.Unit unit : FactionAction.Unit.values()) {
            bad.reportIfNone("action with a number of this kind: " + unit, actions.stream().flatMap(action -> action.numbers().stream())
                    .filter(number -> number.unit() == unit));
        }

        List<Gauge> gauges = read.stream().flatMap(faction -> faction.gauges().stream()).toList();
        bad.reportIfNone("gauge of a faction", gauges.stream());
        bad.reportIfNone("word for what a gauge counts", gauges.stream().filter(gauge -> gauge.unit() != null));
        bad.reportIfNone("message that a step of a gauge is lost", gauges.stream().flatMap(gauge -> gauge.lost().stream()));
        bad.reportIfNone("step of a gauge that opens something", gauges.stream().flatMap(gauge -> gauge.steps().stream())
                .flatMap(step -> step.opens().stream()));

        List<Form> stances = read.stream().flatMap(faction -> faction.stances().stream()).flatMap(stance -> stance.forms().stream()).toList();
        bad.reportIfNone("stance of a faction", stances.stream());
        bad.reportIfNone("time before the first stance", read.stream().flatMap(faction -> faction.beforeTheStances().stream()));
        bad.reportIfNone("answer of the clergy to an action", stances.stream().flatMap(form -> form.actions().stream())
                .flatMap(view -> view.then().stream()));

        List<PriceRule> prices = read.stream().flatMap(faction -> faction.prices().stream()).toList();
        bad.reportIfNone("price that only one faction pays", prices.stream());
        bad.reportIfNone("price that rises, with its numbers", prices.stream().flatMap(price -> price.rises().stream()));
        bad.reportIfNone("change of a price that only one faction pays, with its amount", prices.stream()
                .flatMap(price -> price.changedBy().stream()).filter(change -> change.amount() != null));

        List<Population> people = read.stream().flatMap(faction -> faction.populations().stream()).toList();
        bad.reportIfNone("population of one faction", people.stream());
        bad.reportIfNone("building that a technology or a people of one faction opens, and others have too",
                read.stream().flatMap(faction -> faction.sharedBuildings().stream()));
        bad.reportIfNone("step of a population", people.stream().flatMap(population -> population.collection().stream()));
        bad.reportIfNone("population that an action or a District makes", people.stream().flatMap(population -> population.madeBy().stream()));

        bad.reportIfNone("turn on which a story begins", read.stream().flatMap(faction -> faction.story().starts().stream()));
        bad.reportIfNone("quest that follows another one in the same chapter", read.stream().flatMap(faction -> faction.story().chapters().stream())
                .filter(chapter -> chapter.steps().size() > 1));
        bad.reportIfNone("quest beside the story of a faction", read.stream().flatMap(faction -> faction.story().sideQuests().stream()));
    }

    private MajorFaction faction(Catalogue.Entry entry, Things things, Units units, Heroes heroes, Technologies technologies, Cities cities) {
        Ref faction = entry.ref();
        List<String> traits = factions.traitsOf(faction.key());
        List<String> givers = Stream.concat(traits.stream(), systems.gaugePaths(traits).stream()).toList();
        List<TechnologyRow> ownTechnologies = TechnologyRow.of(faction, technologies.technologies());
        List<Building> own = cities.buildings().stream().filter(building -> building.onlyFor().equals(List.of(faction))).toList();
        List<BuildingRow> ownBuildings = BuildingRow.of(own, cities, things);
        List<Population> people = populations.onlyOf(faction, things);
        Map<String, String> head = heads.getOrDefault(entry.path(), Map.of());
        return MajorFaction.builder()
                .ref(faction)
                .quote(plain(head, "/Quote"))
                .introduction(text(head, "/LobbyIntroduction"))
                .summary(text(head, "/Description"))
                .lore(text(head, "/Lore"))
                .affinity(plain(head, "/AffinityTitle"))
                .affinityEffects(Stream.of(effects.saidOfTrait(traits.getFirst()), effects.appliedByTrait(traits.getFirst()))
                        .flatMap(List::stream).toList())
                .difficulty(plain(head, "/Difficulty"))
                .archetype(plain(head, "/Archetype"))
                .archetypeText(text(head, "/ArchetypeDescription"))
                .leader(leaderOf(traits))
                .howItPlays(cards(head))
                .traits(sayingSomething(traits).flatMap(path -> bad.leaveOutIfBad(path, "trait", () -> trait(path, things)).stream()).toList())
                .startsWith(armyOf(traits))
                .playedByTheComputer(traits.stream().filter(characters::contains)
                        .flatMap(path -> bad.leaveOutIfBad(path, "character for the computer", () -> explained(path, things)).stream()).toList())
                .gauges(systems.gaugesOf(traits))
                .beforeTheStances(stances.before(givers))
                .stances(stances.of(givers, things))
                .actions(actions.of(givers, things))
                .highestLevel(actions.highestLevel(faction, givers))
                .howProjectsArePaid(actions.howProjectsArePaid(givers))
                .prices(systems.pricesOf(faction, traits))
                .terms(systems.termsOf(faction, things.majorFactions()))
                .ownSeats(Stream.ofNullable(heroes.rules().seats()).flatMap(List::stream).filter(seat -> seat.onlyFor().equals(List.of(faction)))
                        .map(seat -> new Seat(seat.name(), seat.words())).toList())
                .units(UnitRow.of(faction, units.units()))
                .heroes(HeroRow.of(faction, heroes.heroes()))
                .technologies(ownTechnologies)
                .buildings(ownBuildings)
                .sharedBuildings(BuildingRow.of(openedBy(ownTechnologies, people, cities).filter(building -> !own.contains(building)).toList(),
                        cities, things))
                .cannotHave(cannotHave(faction, technologies, cities, ownTechnologies, ownBuildings))
                .populations(people)
                .story(stories.storyOf(faction, traits))
                .versions(versionsOf(entry, units))
                .build();
    }

    private String plain(Map<String, String> head, String place) {
        return texts.plain(head.get(place)).orElseThrow(() -> new IllegalStateException("has no text at " + place));
    }

    private List<Piece> text(Map<String, String> head, String place) {
        return texts.read(head.get(place)).orElseThrow(() -> new IllegalStateException("has no text at " + place));
    }

    private List<Card> cards(Map<String, String> head) {
        List<Card> cards = IntStream.iterate(0, index -> head.containsKey("/FactionCharacteristics/" + index + "/Title"), index -> index + 1)
                .mapToObj(index -> "/FactionCharacteristics/" + index)
                .map(card -> new Card(plain(head, card + "/Title"), text(head, card + "/Description"))).toList();
        if (cards.isEmpty()) {
            throw new IllegalStateException("has no cards that say how it plays");
        }
        return cards;
    }

    private String leaderOf(List<String> traits) {
        return names.name(traits.stream().map(leaders::get).filter(Objects::nonNull).findFirst().orElse(null));
    }

    private Stream<String> shownOf(Ref faction) {
        return factions.traitsOf(faction.key()).stream().filter(this::isShown);
    }

    private boolean isShown(String trait) {
        return windows.containsKey(trait) && windows.get(trait).windows.contains(SHOWN);
    }

    /** Those that the game shows, and those that it does not show although they change something. The first of all is the affinity. */
    private Stream<String> sayingSomething(List<String> traits) {
        return traits.stream().skip(1).filter(trait -> isShown(trait) || !effects.appliedByTrait(trait).isEmpty());
    }

    private Explained explained(String path, Things things) {
        Ref trait = catalogue.page(path);
        return new Explained(trait, things.find(trait.key()).orElseThrow().text());
    }

    private Trait trait(String path, Things things) {
        Ref trait = catalogue.page(path);
        List<Ref> gives = effects.given(path).stream().flatMap(gift -> catalogue.at(gift.target()).stream())
                .filter(gift -> GIFTS.contains(gift.kind())).distinct().toList();
        Thing thing = things.find(trait.key()).orElseThrow();
        List<EffectLine> does = whatItDoes(path, thing);
        if (thing.text().isEmpty() && does.isEmpty() && gives.isEmpty()) {
            bad.report(path + " is a trait that the game shows, and the file does not say what it does.");
        }
        return new Trait(trait, thing.text(), does, gives, statuses.stream().filter(one -> one.trait.equals(path))
                .flatMap(one -> catalogue.at(one.status).stream()).filter(named -> named.kind() == Kind.STATUS).distinct()
                .map(status -> new Status(status, things.find(status.key()).orElseThrow().effects())).toList());
    }

    /** The lines of a trait and the effects behind them say the same, so one of them is enough. Of a hidden trait the game says neither. */
    private List<EffectLine> whatItDoes(String path, Thing trait) {
        List<EffectLine> own = EffectLine.underTheirHeadings(trait.effects());
        List<EffectLine> applied = effects.appliedByTrait(path);
        if (isShown(path)) {
            return own.isEmpty() ? applied : own.stream().map(line -> putRight(line, own, applied)).toList();
        }
        return Stream.concat(own.stream(), applied.stream()).map(EffectLine::hiddenByTheGame).toList();
    }

    /** Where every effect behind a line has another number than the line, the line is wrong. Then all effects that no line names belong to it. */
    private static EffectLine putRight(EffectLine line, List<EffectLine> own, List<EffectLine> applied) {
        List<EffectLine> sameWords = applied.stream().filter(effect -> isAbout(line, effect, NUMBERS)).toList();
        if (line.really().isPresent() || sameWords.isEmpty() || sameWords.stream().anyMatch(effect -> isAbout(line, effect, SIGN))) {
            return line;
        }
        String amount = applied.stream().filter(effect -> own.stream().noneMatch(said -> isAbout(said, effect, SIGN)))
                .map(EffectLine::words).collect(joining(", "));
        return new EffectLine(line.text(), line.under(), Optional.of(new Amount(Optional.empty(), amount)));
    }

    /** A line of a tooltip leaves out where the effect happens when the heading above has said it. */
    private static boolean isAbout(EffectLine line, EffectLine effect, Pattern without) {
        String words = without.matcher(line.words()).replaceAll("");
        return !words.isBlank() && without.matcher(effect.words()).replaceAll("").startsWith(words);
    }

    private List<Ref> armyOf(List<String> traits) {
        return traits.stream().flatMap(trait -> effects.given(trait).stream()).filter(gift -> gift.effect().equals(STARTING_ARMY))
                .map(gift -> catalogue.page(gift.target())).toList();
    }

    /** Most factions can have it, and this one has nothing else under its name. */
    private CannotHave cannotHave(Ref faction, Technologies technologies, Cities cities, List<TechnologyRow> ownTechnologies,
                                  List<BuildingRow> ownBuildings) {
        Set<String> own = Stream.concat(ownTechnologies.stream().map(TechnologyRow::ref), ownBuildings.stream().map(BuildingRow::ref)).map(Ref::name)
                .collect(toSet());
        Map<Boolean, List<Building>> byPeople = cities.buildings().stream().collect(partitioningBy(MajorFactionReader::isOpenedByPeople));
        return new CannotHave(
                closedTo(faction, own, technologies.technologies(), Technology::ref, Technology::onlyFor),
                closedTo(faction, own, byPeople.get(false), Building::ref, Building::onlyFor),
                closedTo(faction, own, byPeople.get(true), Building::ref, Building::onlyFor));
    }

    private static Stream<Building> openedBy(List<TechnologyRow> technologies, List<Population> people, Cities cities) {
        Set<Ref> opened = Stream.concat(technologies.stream().flatMap(technology -> technology.opens().stream()),
                people.stream().flatMap(Population::opens)).collect(toSet());
        return cities.buildings().stream().filter(building -> opened.contains(building.ref()));
    }

    private static boolean isOpenedByPeople(Building building) {
        return !building.sources().isEmpty() && building.sources().stream().allMatch(source -> source.way() == Way.POPULATION);
    }

    private <T> List<Ref> closedTo(Ref faction, Set<String> own, List<T> things, Function<T, Ref> ref, Function<T, List<Ref>> onlyFor) {
        return things.stream().filter(thing -> isForMost(onlyFor.apply(thing)) && !onlyFor.apply(thing).contains(faction))
                .map(ref).filter(thing -> !own.contains(thing.name())).sorted(Ref.BY_NAME).toList();
    }

    private boolean isForMost(List<Ref> open) {
        return open.size() * 2 > factions.major().size();
    }

    private List<Version> versionsOf(Catalogue.Entry faction, Units units) {
        Stream<Version> originals = versions.stream().filter(one -> one.version.equals(faction.path()))
                .map(one -> version(faction.ref(), catalogue.page(one.original), Optional.of(units)));
        Stream<Version> others = versions.stream().filter(one -> one.original.equals(faction.path()))
                .map(one -> version(faction.ref(), catalogue.page(one.version), Optional.empty()));
        return Stream.concat(originals, others).toList();
    }

    /** @param compared empty for the original, whose page leads to the comparison */
    private Version version(Ref here, Ref there, Optional<Units> compared) {
        List<Ref> traitsHere = shownOf(here).flatMap(trait -> catalogue.at(trait).stream()).toList();
        List<Ref> traitsThere = shownOf(there).flatMap(trait -> catalogue.at(trait).stream()).toList();
        return new Version(there, compared.isPresent(), without(traitsHere, traitsThere), without(traitsThere, traitsHere),
                compared.map(units -> UnitsCompared.of(here, there, units.units())));
    }

    private static List<Ref> without(Collection<Ref> known, List<Ref> traits) {
        return traits.stream().filter(trait -> !known.contains(trait)).toList();
    }
}
