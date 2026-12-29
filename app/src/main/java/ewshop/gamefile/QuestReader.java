package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Ref;
import ewshop.domain.Things;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Outcomes;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quest.AfterChapter;
import ewshop.domain.quest.Quest.Ending;
import ewshop.domain.quest.Quest.Group;
import ewshop.domain.quest.Quest.Wait;
import ewshop.domain.quest.QuestStory;
import ewshop.domain.quest.QuestStory.Failure;
import ewshop.domain.quest.QuestStory.Road;
import ewshop.domain.quest.QuestStory.Step;
import ewshop.domain.quest.Quests;
import ewshop.domain.quest.Talk;
import ewshop.gamefile.Conditions.Condition;
import ewshop.gamefile.QuestFlow.Version;
import ewshop.gamefile.QuestFlows.Quest;
import ewshop.gamefile.QuestRoads.Node;
import ewshop.gamefile.QuestRoads.Tale;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Puts together the quests and the stories that they tell. */
final class QuestReader {
    private static final Logger LOG = LoggerFactory.getLogger(QuestReader.class);
    private static final Map<String, Group> GROUPS = Map.of("QuestCategory_AwakeningQuest", Group.AWAKENING,
            "QuestCategory_Collectible", Group.CURIOSITY, "QuestCategory_WorldHeroes", Group.HERO, "QuestCategory_MinorGeneric", Group.VILLAGE,
            "QuestCategory_MinorSpecific", Group.VILLAGE, "QuestCategory_TutorialScenario", Group.TUTORIAL);
    private static final Map<String, Boolean> ENDINGS = Map.of("failed", true, "cancelled", false);

    private final Catalogue catalogue;
    private final Factions factions;
    private final QuestFlows quests;
    private final StoryReader stories;
    private final TaskReader tasks;
    private final EarlierSteps earlier;
    private final TalkReader talks;
    private final BadRecords bad;
    private final QuestRoads roads;
    private final Map<String, EventFlow> events;
    /** The events that bring a quest, by its path. */
    private final Map<String, List<QuestFlows.Opened>> openedBy;

    QuestReader(Export export, Catalogue catalogue, Factions factions, QuestFlows quests, StoryReader stories, TalkReader talks,
                TaskReader tasks, EarlierSteps earlier, Map<String, EventFlow> events) {
        this.catalogue = catalogue;
        this.factions = factions;
        this.quests = quests;
        this.stories = stories;
        this.tasks = tasks;
        this.earlier = earlier;
        this.talks = talks;
        bad = export.bad();
        roads = new QuestRoads(quests);
        this.events = events;
        openedBy = quests.reachable().flatMap(quest -> bad.leaveOutIfBad(quest.path(), "quests that come after it",
                () -> quest.answers().flatMap(quest::opened).toList()).stream()).flatMap(List::stream).collect(groupingBy(QuestFlows.Opened::quest));
    }

    Quests read(List<Ref> majorFactions, Things things, List<Event> events) {
        List<Tale> tales = majorFactions.stream().flatMap(faction -> stories.firstOf(factions.traitsOf(faction.key())).stream()
                .flatMap(first -> bad.leaveOutIfBad(first.path(), "story", () -> roads.tale(faction, first)).stream())).toList();
        Map<String, ewshop.domain.quest.Quest> read = quests.all().flatMap(quest -> bad.leaveOutIfBad(quest.path(), "quest", () -> quest(quest, things))
                .map(done -> Map.entry(quest.path(), done)).stream()).collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first,
                LinkedHashMap::new));
        List<QuestStory> told = tales.stream().flatMap(tale -> bad.leaveOutIfBad(tale.nodes().getFirst().quest().path(), "story of a faction",
                () -> story(tale, read)).stream()).toList();
        reportWhatIsUnexplained(read.values(), events);
        return new Quests(read.values().stream().sorted(comparing(ewshop.domain.quest.Quest::ref, Ref.BY_NAME)).toList(), told, events);
    }

    /** Their pages say that there is more. */
    private static void reportWhatIsUnexplained(Collection<ewshop.domain.quest.Quest> quests, List<Event> events) {
        Map<String, Stream<String>> asked = new TreeMap<>();
        quests.forEach(quest -> asked.put(quest.ref().key(), Stream.concat(quest.comes().stream().flatMap(wait -> wait.when().stream()),
                quest.answers().stream().flatMap(answer -> answer.tasks().stream())
                        .flatMap(task -> Stream.concat(task.when().stream(), task.needs().stream())))));
        events.forEach(event -> asked.put(event.ref().key(), Stream.concat(event.comes().stream().flatMap(wait -> wait.when().stream()),
                event.answers().stream().flatMap(answer -> answer.when().stream()))));
        LOG.info("The game data file does not explain something that these ask for: {}", asked.entrySet().stream()
                .filter(one -> one.getValue().anyMatch(WhenInWords::leavesSomethingOut)).map(Map.Entry::getKey).toList());
    }

    private ewshop.domain.quest.Quest quest(Quest quest, Things things) {
        QuestFlow flow = quest.flow();
        List<String> whoGetsIt = factionsOf(quest);
        List<List<JoinedTask>> joined = quest.answers().map(answer -> tasks.read(quest, answer, roads::stop)).toList();
        boolean asks = flow.choices().size() > 1;
        return ewshop.domain.quest.Quest.builder()
                .ref(quest.ref())
                .reachable(quest.reachable())
                .group(groupOf(quest))
                .text(things.find(quest.ref().key()).orElseThrow().text())
                .place(roads.placeOf(quest))
                .factions(whoGetsIt == null ? null : whoGetsIt.stream().map(catalogue::withKey).toList())
                .customFaction(flow.story().factions() == null ? whoGetsIt != null && isPossibleForACustomFaction(quest)
                        : Boolean.TRUE.equals(flow.story().customFaction()))
                .minorFaction(Optional.ofNullable(flow.story().minorFaction()).map(catalogue::withKey))
                .comes(waitOf(quest))
                .question(asks ? talks.question(flow.windows(), flow.opening()) : List.of())
                .answers(quest.answers().map(answer -> answer(quest, answer, joined.get(answer))).toList())
                .meets(roads.meetingPoint(quest).map(roads::stop))
                .endsWhen(Stream.ofNullable(flow.story().endings()).flatMap(List::stream)
                        .map(ending -> new Ending(Json.word(ENDINGS, ending.result()), ending.plain())).toList())
                .opening(talks.read(flow.windows(), flow.opening()))
                .talks(quest.answers().flatMap(answer -> talks(quest, answer, joined.get(answer)).stream()).toList())
                .build();
    }

    private Optional<Group> groupOf(Quest quest) {
        return roads.placeOf(quest).map(Place::afterFailure).map(afterFailure -> afterFailure ? Group.AFTER_FAILURE : Group.STORY)
                .or(() -> quests.pool(quest.path()).map(GROUPS::get));
    }

    private Answer answer(Quest quest, int answer, List<JoinedTask> joined) {
        Optional<Outcomes> gives = TaskReader.givenByAll(joined);
        return new Answer(quests.words(quest.path(), answer), joined.stream().map(JoinedTask::task)
                .map(task -> gives.isPresent() ? task.toBuilder().gives(Optional.empty()).build() : task).toList(),
                WhenTasksCome.areDecided(joined), gives);
    }

    private List<Talk> talks(Quest quest, int answer, List<JoinedTask> joined) {
        var byDialogs = new LinkedHashMap<List<Optional<String>>, List<Integer>>();
        for (int task = 0; task < joined.size(); task++) {
            for (Version version : joined.get(task).all()) {
                List<Integer> with = byDialogs.computeIfAbsent(List.of(Optional.ofNullable(version.startDialog()),
                        Optional.ofNullable(version.endDialog())), _ -> new ArrayList<>());
                if (!with.contains(task)) {
                    with.add(task);
                }
            }
        }
        var windows = quest.flow().windows();
        return byDialogs.entrySet().stream().map(talk -> new Talk(answer, talk.getValue(),
                        talks.read(windows, talk.getKey().getFirst().orElse(null)), talks.read(windows, talk.getKey().getLast().orElse(null))))
                .filter(talk -> !talk.before().isEmpty() || !talk.after().isEmpty()).toList();
    }

    /** What holds for one of the events and not for another, such as the faction, is not what the quest waits for. */
    private Optional<Wait> waitOf(Quest quest) {
        List<EventFlow> waiting = openedBy.getOrDefault(quest.path(), List.of()).stream()
                .map(opened -> events.get(opened.event())).distinct().toList();
        if (waiting.isEmpty() || waiting.contains(null)) {
            return Optional.empty();
        }
        List<List<String>> conditions = waiting.stream().map(event -> Conditions.of(event.trigger().onlyIf()).stream()
                .flatMap(condition -> earlier.named(condition, quest, roads::stop)).map(Condition::plainOrUnexplained).toList()).toList();
        Optional<Integer> fromTurn = waiting.stream()
                .flatMap(event -> Stream.ofNullable(event.pause())).flatMap(pause -> Stream.ofNullable(pause.fromStart()))
                .min(Integer::compare).filter(turn -> turn > 1);
        List<String> always = conditions.getFirst().stream().filter(one -> conditions.stream().allMatch(all -> all.contains(one))).toList();
        return Optional.of(new Wait(fromTurn, afterChapter(quest, waiting), Optional.empty(), WhenInWords.allOf(always)));
    }

    /** The events that open the chapters of a story are of one kind, and one waits for the other. */
    private Optional<AfterChapter> afterChapter(Quest quest, List<EventFlow> waiting) {
        Optional<EventFlow.After> after = waiting.stream().flatMap(event -> event.afterItsOwnKind().stream())
                .filter(own -> own.turns() > 0).min(comparing(EventFlow.After::turns));
        return after.flatMap(own -> roads.placeOf(quest).flatMap(place -> quests.reachable()
                .filter(other -> isOpenedBy(own.category(), other.path()))
                .flatMap(other -> roads.placeOf(other).stream()
                        .filter(earlier -> earlier.faction().equals(place.faction()) && earlier.chapter() < place.chapter())
                        .map(earlier -> new AfterChapter(own.turns(), earlier.chapter(), other.ref())))
                .max(comparing(AfterChapter::chapter))));
    }

    private boolean isOpenedBy(String kindOfEvent, String quest) {
        return openedBy.getOrDefault(quest, List.of()).stream().flatMap(opened -> Stream.ofNullable(events.get(opened.event())))
                .anyMatch(event -> event.afterItsOwnKind().filter(own -> own.category().equals(kindOfEvent)).isPresent());
    }

    /** Null when it comes to whoever plays. */
    private @Nullable List<String> factionsOf(Quest quest) {
        List<String> told = quest.flow().story().factions();
        List<String> everybody = told == null ? factions.major() : told;
        List<String> possible = everybody.stream().filter(faction -> isPossibleFor(faction, quest)).toList();
        return told == null && (!quest.reachable() || possible.size() == everybody.size()) ? null : possible;
    }

    /** The file says who can start a quest. A task can still ask for a faction or its affinity, and without any task the quest never comes. */
    private boolean isPossibleFor(String faction, Quest quest) {
        return quest.answers().anyMatch(answer -> quest.versions(answer).stream()
                .anyMatch(version -> whomItAsksFor(quest, answer, version).allMatch(asked -> asked.factions.contains(faction) != asked.absent)));
    }

    /** What a task asks of the faction that is played. */
    private record Asked(List<String> factions, boolean absent, boolean byAffinity) {}

    private Stream<Asked> whomItAsksFor(Quest quest, int answer, int version) {
        String place = "$.choices[%d].steps[%d].picks.conditions[%%d].records[0]".formatted(answer, version);
        Conditions picks = quest.flow().choices().get(answer).steps().get(version).picks();
        List<Condition> all = picks == null ? List.of() : picks.conditions();
        return IntStream.range(0, all.size()).boxed().filter(index -> all.get(index).asksWhomThePlayerPlays()).map(index -> {
            Condition condition = all.get(index);
            boolean byAffinity = condition.type().equals(Condition.AFFINITY);
            List<String> whom = byAffinity ? factions.withTrait(quest.links().get(place.formatted(index)))
                    : Optional.ofNullable(condition.factions()).orElse(condition.records());
            return new Asked(whom, condition.absent(), byAffinity);
        });
    }

    /** A faction of the player's own has the affinity of another one, but it never is that faction. */
    private boolean isPossibleForACustomFaction(Quest quest) {
        return quest.answers().anyMatch(answer -> quest.versions(answer).stream()
                .anyMatch(version -> whomItAsksFor(quest, answer, version).allMatch(asked -> asked.absent || asked.byAffinity)));
    }

    private QuestStory story(Tale tale, Map<String, ewshop.domain.quest.Quest> read) {
        List<Node> all = tale.nodes().stream().flatMap(Node::all).toList();
        return new QuestStory(tale.faction(), stories.startsOf(factions.traitsOf(tale.faction().key())),
                (int) all.stream().map(node -> node.quest().chapter().number()).distinct().count(), all.size(),
                (int) all.stream().filter(node -> node.quest().flow().choices().size() > 1).count(), steps(tale.nodes(), read),
                tale.afterFailing().stream().map(road -> new Failure(roads.stop(road.quest()), steps(road.nodes(), read))).toList());
    }

    private static List<Step> steps(List<Node> nodes, Map<String, ewshop.domain.quest.Quest> read) {
        return nodes.stream().filter(node -> read.containsKey(node.quest().path())).map(node -> {
            ewshop.domain.quest.Quest quest = read.get(node.quest().path());
            return new Step(quest.ref(), quest.place().orElseThrow(), node.canBeSkipped(), quest.comes(),
                    quest.answers().stream().map(Answer::inARow).toList(),
                    node.roads().stream().map(road -> new Road(road.after(), steps(road.nodes(), read))).toList());
        }).toList();
    }
}
