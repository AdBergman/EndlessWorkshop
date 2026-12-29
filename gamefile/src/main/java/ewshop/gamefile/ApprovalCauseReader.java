package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.flatMapping;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toCollection;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Approval.ByTechnology;
import ewshop.domain.Approval.Cause;
import ewshop.domain.Approval.ForATime;
import ewshop.domain.Approval.Needs;
import ewshop.domain.Approval.OfFaction;
import ewshop.domain.ApprovalAction;
import ewshop.domain.Building;
import ewshop.domain.Cities;
import ewshop.domain.District;
import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.How;
import ewshop.domain.Heroes;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Technologies;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Yield;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.Population;
import ewshop.domain.quest.Outcome;
import ewshop.domain.quest.Outcome.Sort;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quests;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.UnaryOperator;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** Reads everything that raises Approval and everything that takes some. What a line does to a yield, every page asks in the same way. */
final class ApprovalCauseReader {
    private static final Set<Kind> RAISE_IT = Set.of(Kind.COUNCILOR_EFFECT, Kind.POINT_OF_INTEREST, Kind.POPULATION, Kind.STATUS);
    private static final Set<Kind> TAKE_SOME = Set.of(Kind.IMPROVEMENT, Kind.POPULATION, Kind.COUNCILOR_EFFECT, Kind.STATUS);
    /** It holds the Approval of the Capital at one number, and so its line neither gives nor takes. */
    private static final String VELVET_GLOVE = "CouncilorEffectDefinition_Society15";
    /** It takes a share of all yields, which grows with the Districts that it has reached. */
    private static final String CORRUPTION = "Status_Settlement_CorruptionNegative";

    /**
     * Nothing in the file gives these. Whose they are, only the words of the game say: "Sacrifice for the Realm will turn Minor Faction
     * Population into Last Lords Population", "This City is knighting its non-Last Lord Populations" and "An action available on the City
     * Panel of Tahuk Cities". Religious Unrest is not among them: it comes with Called Population, which the Tahuks can send to other empires.
     */
    private static final Map<String, String> OF_ONE_FACTION = Map.of(
            "Status_City_ForeignPopulationConsumption", "Faction_LastLord",
            "Status_City_ForeignPopulationKnighting", "Faction_LastLord",
            "Status_Settlement_MonsoonFestival", "Faction_Mukag");

    /** Of a status that comes in steps, one takes the place of another. */
    private static final String OTHER_STEPS =
            "SELECT DISTINCT to_key FROM edges WHERE from_key IN (:keys) AND to_category = from_category AND proof = 'proven'";

    record Causes(List<ByTechnology> technologies, List<Cause> gains, List<Cause> losses, List<ForATime> givenByEvents,
                  List<ForATime> takenByEvents, List<OfFaction> fromFactions, List<ApprovalAction> fromActions) {}

    private final Export export;
    private final Catalogue catalogue;
    private final YieldReader yields;
    private final DistrictIndex districts;
    private final LibraryReader libraries;

    ApprovalCauseReader(Export export, Catalogue catalogue, YieldReader yields, DistrictIndex districts, LibraryReader libraries) {
        this.export = export;
        this.catalogue = catalogue;
        this.yields = yields;
        this.districts = districts;
        this.libraries = libraries;
    }

    Causes read(Things things, Technologies technologies, Cities cities, Heroes heroes, Quests quests, List<MajorFaction> majorFactions,
                List<MinorFaction> minorFactions) {
        List<Outcome> forATime = quests.events().stream().flatMap(event -> event.answers().stream())
                .flatMap(answer -> answer.gives().shown().stream()).filter(outcome -> outcome.sort() == Sort.STATUS && outcome.turns().isPresent())
                .toList();
        List<Thing> lasting = lasting(things, forATime);
        List<Building> buildings = cities.districts().stream().map(District::building).toList();
        Stream<Cause> gains = Stream.of(ofThings(lasting, RAISE_IT, ApprovalCauseReader::raising),
                things.find(VELVET_GLOVE).stream().map(glove -> cause(glove.ref(), glove.effects())),
                Stream.concat(majorFactions.stream().flatMap(faction -> faction.populations().stream()),
                        minorFactions.stream().flatMap(faction -> faction.populations().stream())).flatMap(ApprovalCauseReader::ofEnough),
                minorFactions.stream().flatMap(ApprovalCauseReader::ofAProtectorate),
                heroes.traits().stream().map(trait -> cause(trait.ref(), raising(trait.effects())))).flatMap(all -> all);
        return new Causes(ofTechnologies(technologies), inOrder(gains.filter(cause -> !cause.lines().isEmpty()), buildings),
                inOrder(ofThings(lasting, TAKE_SOME, ApprovalCauseReader::taking)
                        .filter(cause -> !cause.lines().isEmpty() || cause.by().key().equals(CORRUPTION)), buildings),
                fromEvents(forATime, ApprovalCauseReader::raising), fromEvents(forATime, ApprovalCauseReader::taking),
                Stream.concat(majorFactions.stream().flatMap(faction -> fromTraits(faction, technologies)),
                        quests.quests().stream().filter(Quest::reachable).flatMap(quest -> fromTraits(quest, things))).toList(),
                majorFactions.stream().flatMap(ApprovalAction::of).toList());
    }

    /** What an event gives for a time stands with the events. Nothing gives the other steps of it. */
    private List<Thing> lasting(Things things, List<Outcome> forATime) {
        Set<String> fromEvents = forATime.stream().flatMap(outcome -> outcome.things().stream()).map(Ref::key).collect(toSet());
        fromEvents.addAll(export.sql(OTHER_STEPS).param("keys", Set.copyOf(fromEvents)).query(String.class).list());
        return things.byKey().values().stream().filter(thing -> thing.listed() && !fromEvents.contains(thing.ref().key())).toList();
    }

    private static Stream<Cause> ofThings(List<Thing> things, Set<Kind> kinds, UnaryOperator<List<EffectLine>> wanted) {
        return things.stream().filter(thing -> kinds.contains(thing.ref().kind())).map(thing -> cause(thing.ref(), wanted.apply(thing.effects())));
    }

    private static Cause cause(Ref by, List<EffectLine> lines) {
        return new Cause(by, Optional.empty(), lines, List.of());
    }

    /** What enough of them bring. */
    private static Stream<Cause> ofEnough(Population people) {
        return people.collection().stream().map(step ->
                new Cause(people.ref(), Optional.of(new Needs(step.at(), step.exceptions())), raising(step.effects()), List.of()));
    }

    private static Stream<Cause> ofAProtectorate(MinorFaction faction) {
        return faction.alliance().stream().map(alliance -> cause(faction.ref(), raising(alliance.effects())));
    }

    private static List<ByTechnology> ofTechnologies(Technologies technologies) {
        return technologies.technologies().stream()
                .map(one -> new ByTechnology(one.ref(), one.era(), one.lowestPrice(), raising(one.effects()), one.onlyFor()))
                .filter(one -> !one.lines().isEmpty()).toList();
    }

    private List<Cause> inOrder(Stream<Cause> causes, List<Building> buildings) {
        return causes.flatMap(cause -> export.bad().leaveOutIfBad(cause.by().key() + " as a cause of Approval", "for whom it is",
                        () -> cause.withOnlyFor(onlyFor(cause, buildings))).stream())
                .sorted(comparing((Cause cause) -> cause.by().kind()).thenComparing(this::greatest).thenComparing(Cause::by, Ref.BY_NAME)).toList();
    }

    private int greatest(Cause cause) {
        return -amounts(cause.lines()).map(Math::abs).max().orElse(0);
    }

    /** A line about a Bridge is of no use to a faction that cannot build one. */
    private List<Ref> onlyFor(Cause cause, List<Building> buildings) {
        String faction = OF_ONE_FACTION.get(cause.by().key());
        if (faction != null) {
            return List.of(catalogue.withKey(faction));
        }
        List<List<Ref>> users = cause.lines().stream().map(districts::namedIn).flatMap(named -> named.isEmpty() ? Stream.of(List.<Ref>of())
                : buildings.stream().filter(building -> named.contains(building.ref())).map(Building::onlyFor)).toList();
        return users.stream().anyMatch(List::isEmpty) ? List.of() : users.stream().flatMap(Collection::stream).distinct().sorted(Ref.BY_NAME).toList();
    }

    private List<ForATime> fromEvents(List<Outcome> forATime, UnaryOperator<List<EffectLine>> wanted) {
        Map<Integer, Set<Integer>> amounts = forATime.stream().collect(groupingBy(outcome -> outcome.turns().orElseThrow(), TreeMap::new,
                flatMapping(status -> amounts(wanted.apply(status.does())).boxed(), toCollection(() -> new TreeSet<>(comparing(Math::abs))))));
        return amounts.entrySet().stream().filter(time -> !time.getValue().isEmpty())
                .map(time -> new ForATime(time.getKey(), List.copyOf(time.getValue()))).toList();
    }

    private IntStream amounts(List<EffectLine> lines) {
        return lines.stream().flatMap(line -> yields.changesIn(line, List.of()).stream()).filter(change -> change.of() == Yield.Kind.APPROVAL)
                .flatMap(change -> change.amount().stream()).mapToInt(Integer::intValue);
    }

    private Stream<OfFaction> fromTraits(MajorFaction faction, Technologies technologies) {
        return faction.traits().stream().map(trait -> {
            List<EffectLine> lines = raising(trait.effects());
            return new OfFaction(faction.ref(), trait.ref(), Optional.empty(), lines, libraries.neededFor(lines, technologies));
        }).filter(one -> !one.lines().isEmpty());
    }

    private static Stream<OfFaction> fromTraits(Quest quest, Things things) {
        List<Thing> traits = things.behind(quest.answers().stream().flatMap(answer -> answer.everything())
                .filter(outcome -> outcome.sort() == Sort.TRAIT).flatMap(outcome -> outcome.things().stream()));
        return Stream.ofNullable(quest.factions()).flatMap(List::stream).flatMap(faction -> traits.stream()
                        .map(trait -> new OfFaction(faction, trait.ref(), Optional.of(quest.ref()), raising(trait.effects()), Optional.empty())))
                .filter(one -> !one.lines().isEmpty());
    }

    private static List<EffectLine> taking(List<EffectLine> lines) {
        return lines.stream().filter(line -> line.does(How.TAKES, Yield.Kind.APPROVAL)).toList();
    }

    /** With the heading that a line stands under. */
    private static List<EffectLine> raising(List<EffectLine> lines) {
        List<EffectLine> raising = new ArrayList<>();
        Optional<EffectLine> heading = Optional.empty();
        for (EffectLine line : lines) {
            if (!line.under()) {
                heading = Optional.of(line);
            }
            if (line.does(How.GIVES, Yield.Kind.APPROVAL) || line.does(How.SAVES, Yield.Kind.APPROVAL)) {
                heading.filter(one -> line.under() && !raising.contains(one)).ifPresent(raising::add);
                raising.add(line);
            }
        }
        return raising;
    }
}
