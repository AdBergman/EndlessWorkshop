package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.partitioningBy;
import static java.util.stream.Collectors.toSet;

import ewshop.atelier.Conditions.Condition;
import ewshop.atelier.OutcomeReader.Found;
import ewshop.core.Ref;
import ewshop.core.quest.Event;
import ewshop.core.quest.Event.Choice;
import ewshop.core.quest.Event.Moment;
import ewshop.core.quest.Event.Nobodys;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcomes;
import ewshop.core.quest.Quest.AfterAnother;
import ewshop.core.quest.Quest.Wait;
import java.util.IntSummaryStatistics;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Puts together the events that open a window. */
final class EventReader {
    private static final Map<String, Moment> MOMENTS = Map.ofEntries(
            Map.entry("SimulationEvent_TurnBegin", Moment.TURN_BEGINS),
            Map.entry("SimulationEvent_CollectibleCollected", Moment.CURIOSITY),
            Map.entry("SimulationEvent_TormentedGaugeMaxReached", Moment.DOOMWRAITH),
            Map.entry("SimulationEvent_NaturalWonderDiscovered", Moment.NATURAL_WONDER),
            Map.entry("SimulationEvent_MonsoonIsOngoing", Moment.MONSOON),
            Map.entry("SimulationEvent_TidefallOccurredRecently", Moment.TIDEFALL),
            Map.entry("SimulationEvent_WarIsOngoing", Moment.WAR),
            Map.entry("SimulationEvent_TriggerCouncilEvent", Moment.COUNCIL),
            Map.entry("SimulationEvent_RazeBoroughStarted", Moment.RAZING_BEGINS),
            Map.entry("SimulationEvent_RazeBoroughSucceeded", Moment.RAZED),
            Map.entry("SimulationEvent_FriendKilled", Moment.FRIEND_KILLED),
            Map.entry("SimulationEvent_PartnerKilled", Moment.PARTNER_KILLED),
            Map.entry("SimulationEvent_BattleWonAgainstMajor", Moment.BATTLE_WON));

    private static final String ONCE = "once";
    /** Where most Doomwraith events work. The file has no better words for it, and the player sees which of his settlements it is. */
    private static final String SETTLEMENT = "the settlement of the event";
    private static final String UNDER_ITS_INFLUENCE = "your City or Camp under Doomwraith Influence";

    /** What the event picked, without "of yours". */
    private static final Pattern PICKED = Pattern.compile("\\bthe ((?!the )\\w+(?: (?!the )\\w+)*?)(?: of yours)? the event picked");

    private final Catalogue catalogue;
    private final SpokenTexts texts;
    private final TalkReader talks;
    private final OutcomeReader outcomes;
    private final Map<String, EventFlow> events;
    private final Map<String, Map<String, String>> links;
    private final BadRecords bad;

    EventReader(Export export, Catalogue catalogue, SpokenTexts texts, TalkReader talks, OutcomeReader outcomes, Map<String, EventFlow> events) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.talks = talks;
        this.outcomes = outcomes;
        this.events = events;
        links = export.links("narrativeEvent");
        bad = export.bad();
    }

    /** By name. */
    List<Event> read() {
        return events.entrySet().stream().flatMap(event -> catalogue.at(event.getKey()).stream()
                        .flatMap(ref -> bad.leaveOutIfBad(event.getKey(), "event", () -> event(event.getKey(), ref, event.getValue())).stream()))
                .sorted(comparing(Event::ref, Ref.BY_NAME)).toList();
    }

    private Event event(String path, Ref ref, EventFlow flow) {
        Moment moment = Json.word(MOMENTS, flow.trigger().event());
        List<Condition> asked = Stream.of(flow.trigger().onlyIf(), flow.trigger().picks()).flatMap(some -> Conditions.of(some).stream()).toList();
        Map<Boolean, List<Integer>> answers = IntStream.range(0, flow.answers().size())
                .filter(index -> !Conditions.isNever(flow.answers().get(index).onlyIf())).boxed()
                .collect(partitioningBy(index -> isForSomebody(flow.answers().get(index), asked)));
        List<Integer> possible = answers.get(true);
        return Event.builder()
                .ref(ref)
                .moment(moment)
                .onlyFor(onlyFor(asked))
                .notFor(notFor(asked))
                .broughtBy(Stream.ofNullable(flow.trigger().raisedBy()).flatMap(by -> by.factions().stream()).map(catalogue::withKey).toList())
                .comes(waitOf(flow.pause(), when(asked)))
                .once(flow.again().equals(ONCE))
                .question(talks.question(flow.windows(), flow.opening()))
                .answers(possible.stream().map(index -> choice(path, index, flow.answers().get(index), asked, moment)).toList())
                .nobodys(answers.get(false).stream().map(index -> flow.answers().get(index))
                        .map(answer -> new Nobodys(words(answer), onlyFor(Conditions.of(answer.onlyIf())))).toList())
                .opening(talks.read(flow.windows(), flow.opening()))
                .after(possible.stream().map(index -> talks.read(flow.windows(), flow.answers().get(index).dialog())).toList())
                .build();
    }

    /** An answer can ask for the very trait that keeps the event away. */
    private static boolean isForSomebody(EventFlow.Choice answer, List<Condition> asked) {
        return Conditions.of(answer.onlyIf()).stream().noneMatch(one -> asked.stream().anyMatch(other -> !one.records().isEmpty()
                && one.records().equals(other.records()) && one.type().equals(other.type()) && !one.absent().equals(other.absent())));
    }

    private String words(EventFlow.Choice answer) {
        return texts.plain(answer.title()).orElseThrow(() -> new IllegalStateException("has an answer without a word"));
    }

    private static Optional<Wait> waitOf(EventFlow.@Nullable Pause pause, Optional<String> when) {
        Optional<Integer> fromTurn = Optional.ofNullable(pause).map(EventFlow.Pause::fromStart).filter(turn -> turn > 1);
        IntSummaryStatistics turns = Optional.ofNullable(pause).map(EventFlow.Pause::after).stream().flatMap(List::stream)
                .mapToInt(EventFlow.After::turns).summaryStatistics();
        Optional<AfterAnother> afterAnother = turns.getCount() == 0 || turns.getMax() == 0 ? Optional.empty()
                : Optional.of(new AfterAnother(turns.getMin(), turns.getMax()));
        return fromTurn.isEmpty() && afterAnother.isEmpty() && when.isEmpty() ? Optional.empty()
                : Optional.of(new Wait(fromTurn, Optional.empty(), afterAnother, when));
    }

    private Choice choice(String path, int index, EventFlow.Choice answer, List<Condition> asked, Moment moment) {
        Set<String> known = asked.stream().map(Condition::plain).collect(toSet());
        List<Condition> conditions = Conditions.of(answer.onlyIf()).stream().filter(condition -> !known.contains(condition.plain())).toList();
        List<Found> effects = Found.in(path, answer.effects(), "$.answers[" + index + "].effects", links.getOrDefault(path, Map.of()));
        Outcomes gives = outcomes.read(effects, asked).map(outcome -> inFewWords(outcome, moment));
        return new Choice(words(answer), texts.plain(answer.description()), when(conditions),
                onlyFor(conditions), notFor(conditions), gives,
                gives.giveSomethingThatStays(), gives.takeSomething());
    }

    private static Outcome inFewWords(Outcome outcome, Moment moment) {
        return outcome.toBuilder().where(outcome.where()
                .map(where -> moment == Moment.DOOMWRAITH ? where.replace(SETTLEMENT, UNDER_ITS_INFLUENCE) : where)
                .map(EventReader::inFewWords)).build();
    }

    /** The event itself tells of them, so "the army of yours the event picked" is "that army". */
    private static String inFewWords(String words) {
        return PICKED.matcher(words.replace("the Hero whose partner the event picked", "that Hero's partner")
                .replace("the army of the Hero the event picked", "that Hero's army")
                .replace("each army of yours the event picked", "each of those armies")
                .replace("the second army of yours the event picked", "the second army")).replaceAll("that $1");
    }

    private List<Ref> onlyFor(List<Condition> conditions) {
        return conditions.stream().filter(condition -> !condition.absent()).flatMap(condition -> condition.whomHePlays().stream())
                .distinct().map(catalogue::withKey).toList();
    }

    private List<Ref> notFor(List<Condition> conditions) {
        return Stream.concat(conditions.stream().filter(Condition::absent).flatMap(condition -> condition.whomHePlays().stream()),
                conditions.stream().flatMap(condition -> condition.forWhomItNeverHolds().stream())).distinct().map(catalogue::withKey).toList();
    }

    private static Optional<String> when(List<Condition> conditions) {
        return WhenInWords.allOf(conditions.stream().filter(condition -> condition.whomHePlays().isEmpty())
                .filter(condition -> !condition.isAMark() && !condition.isAboutTheReader())
                .map(Condition::plain).map(EventReader::inFewWords).toList());
    }
}
