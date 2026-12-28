package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.atelier.Conditions.Condition;
import ewshop.atelier.QuestFlow.Version;
import ewshop.atelier.QuestFlows.Quest;
import ewshop.atelier.QuestRoads.Node;
import ewshop.atelier.QuestRoads.Tale;
import ewshop.atelier.TaskReader.Joined;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.quest.Answer;
import ewshop.core.quest.Event;
import ewshop.core.quest.Outcomes;
import ewshop.core.quest.Place;
import ewshop.core.quest.Quest.Ending;
import ewshop.core.quest.Quest.Group;
import ewshop.core.quest.Quest.Wait;
import ewshop.core.quest.QuestStory;
import ewshop.core.quest.QuestStory.Failure;
import ewshop.core.quest.QuestStory.Road;
import ewshop.core.quest.QuestStory.Step;
import ewshop.core.quest.Quests;
import ewshop.core.quest.Talk;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** Puts together the quests and the stories that they tell. */
final class QuestReader {
    private static final Map<String, Group> GROUPS = Map.of("QuestCategory_AwakeningQuest", Group.AWAKENING,
            "QuestCategory_Collectible", Group.CURIOSITY, "QuestCategory_WorldHeroes", Group.HERO, "QuestCategory_MinorGeneric", Group.VILLAGE,
            "QuestCategory_MinorSpecific", Group.VILLAGE, "QuestCategory_TutorialScenario", Group.TUTORIAL);
    private static final Map<String, Boolean> ENDINGS = Map.of("failed", true, "cancelled", false);

    private final Catalogue catalogue;
    private final QuestFlows quests;
    private final StoryReader stories;
    private final SpokenTexts texts;
    private final TaskReader tasks;
    private final TalkReader talks;
    private final BadRecords bad;
    private final QuestRoads roads;
    private final Map<String, EventFlow> events;
    /** The events that bring a quest, by its path. */
    private final Map<String, List<QuestFlows.Opened>> openedBy;

    QuestReader(Export export, Catalogue catalogue, QuestFlows quests, StoryReader stories, SpokenTexts texts, TalkReader talks,
                TaskReader tasks, Map<String, EventFlow> events) {
        this.catalogue = catalogue;
        this.quests = quests;
        this.stories = stories;
        this.texts = texts;
        this.tasks = tasks;
        this.talks = talks;
        bad = export.bad();
        roads = new QuestRoads(quests, texts);
        this.events = events;
        openedBy = quests.reachable().flatMap(quest -> quest.answers().flatMap(quest::opened)).collect(groupingBy(QuestFlows.Opened::quest));
    }

    Quests read(List<Ref> factions, Factions factionsOfTheGame, Things things, List<Event> events) {
        List<Tale> tales = factions.stream().flatMap(faction -> stories.firstOf(factionsOfTheGame.traitsOf(faction.key())).stream()
                .flatMap(first -> bad.leaveOutIfBad(first.path(), "story", () -> roads.tale(faction, first)).stream())).toList();
        Map<String, ewshop.core.quest.Quest> read = quests.all().flatMap(quest -> bad.leaveOutIfBad(quest.path(), "quest", () -> quest(quest, things))
                .map(done -> Map.entry(quest.path(), done)).stream()).collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first,
                LinkedHashMap::new));
        List<QuestStory> told = tales.stream().flatMap(tale -> bad.leaveOutIfBad(tale.nodes().getFirst().quest().path(), "story of a faction",
                () -> story(tale, read, factionsOfTheGame)).stream()).toList();
        return new Quests(read.values().stream().sorted(comparing(ewshop.core.quest.Quest::ref, Ref.BY_NAME)).toList(), told, events);
    }

    private ewshop.core.quest.Quest quest(Quest quest, Things things) {
        QuestFlow flow = quest.flow();
        List<List<Joined>> joined = quest.answers().map(answer -> tasks.read(quest, answer, roads::stop)).toList();
        boolean asks = flow.choices().size() > 1;
        return ewshop.core.quest.Quest.builder()
                .ref(quest.ref())
                .reachable(quest.reachable())
                .group(groupOf(quest))
                .text(things.find(quest.ref().key()).orElseThrow().text())
                .place(roads.placeOf(quest))
                .factions(flow.story().factions() == null ? null : flow.story().factions().stream().map(catalogue::withKey).toList())
                .customFaction(Boolean.TRUE.equals(flow.story().customFaction()))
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

    private Answer answer(Quest quest, int answer, List<Joined> joined) {
        Optional<Outcomes> gives = TaskReader.givenByAll(joined);
        return new Answer(texts.plain(quest.button(answer)), joined.stream().map(Joined::task)
                .map(task -> gives.isPresent() ? task.toBuilder().gives(Optional.empty()).build() : task).toList(), gives);
    }

    private List<Talk> talks(Quest quest, int answer, List<Joined> joined) {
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
                .filter(condition -> !condition.isAMark()).map(Condition::plain).toList()).toList();
        Optional<Integer> fromTurn = waiting.stream()
                .flatMap(event -> Stream.ofNullable(event.pause())).flatMap(pause -> Stream.ofNullable(pause.fromStart()))
                .min(Integer::compare).filter(turn -> turn > 1);
        return Optional.of(new Wait(fromTurn, conditions.getFirst().stream().filter(one -> conditions.stream().allMatch(all -> all.contains(one)))
                .toList()));
    }

    private QuestStory story(Tale tale, Map<String, ewshop.core.quest.Quest> read, Factions factions) {
        List<Node> all = tale.nodes().stream().flatMap(Node::all).toList();
        return new QuestStory(tale.faction(), stories.startsOf(factions.traitsOf(tale.faction().key())),
                (int) all.stream().map(node -> node.quest().chapter().number()).distinct().count(), all.size(),
                (int) all.stream().filter(node -> node.quest().flow().choices().size() > 1).count(), steps(tale.nodes(), read),
                tale.afterFailing().stream().map(road -> new Failure(roads.stop(road.quest()), steps(road.nodes(), read))).toList());
    }

    private static List<Step> steps(List<Node> nodes, Map<String, ewshop.core.quest.Quest> read) {
        return nodes.stream().filter(node -> read.containsKey(node.quest().path())).map(node -> {
            ewshop.core.quest.Quest quest = read.get(node.quest().path());
            return new Step(quest.ref(), quest.place().orElseThrow(), node.canBeSkipped(), quest.comes(),
                    quest.answers().stream().map(Answer::inARow).toList(),
                    node.roads().stream().map(road -> new Road(road.after(), steps(road.nodes(), read))).toList());
        }).toList();
    }
}
