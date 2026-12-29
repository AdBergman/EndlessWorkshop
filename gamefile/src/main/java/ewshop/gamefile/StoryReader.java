package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.domain.Ref;
import ewshop.domain.faction.Stance;
import ewshop.domain.faction.Story;
import ewshop.domain.faction.Story.Chapter;
import ewshop.domain.faction.Story.Start;
import ewshop.gamefile.QuestFlows.Quest;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.IntStream;
import org.jspecify.annotations.Nullable;

/** Reads the quests of the factions, as far as their pages name them. */
final class StoryReader {
    /**
     * What puts an empire into a state: an answer in a quest, and one of the outcomes that the answer can have. The game draws one of those
     * that are possible. A quest with a single answer asks nothing; then the answer before it is the one that led there.
     */
    private static final String STATES = """
            WITH answers AS (
                SELECT quest.path, choice.key AS number, '$.choices[' || choice.key || ']' AS place, choice.value ->> '$.steps' AS outcomes
                FROM derived_fields quest JOIN json_each(quest.value, '$.choices') choice
                WHERE quest.field = 'questFlow')
            SELECT state.path AS quest, state.to_path AS state, answers.number AS answer, outcome.key AS outcome,
                   earlier.path AS earlierQuest, earlier.number AS earlierAnswer, coalesce(outcome.value ->> '$.onlyIf.never', 0) AS never,
                   (SELECT count(*) FROM json_each(answers.outcomes) other WHERE other.value ->> '$.onlyIf.never' IS NULL) AS possible
            FROM derived_links state
            JOIN answers ON answers.path = state.path
            JOIN json_each(answers.outcomes) outcome ON state.place LIKE answers.place || '.steps[' || outcome.key || ']%'
            LEFT JOIN derived_links led ON led.field = 'questFlow' AND led.to_path = state.path
                AND led.place LIKE '$.choices[%].next' AND led.place NOT LIKE '%.steps[%'
            LEFT JOIN answers earlier ON earlier.path = led.path AND led.place = earlier.place || '.next'
            WHERE state.field = 'questFlow' AND state.to_category = 'EmpireFactionStateDefinition'
            """;

    private static final Comparator<Quest> IN_ORDER = Comparator.comparing((Quest quest) -> quest.chapter().number())
            .thenComparing(quest -> quest.chapter().chapter()).thenComparing(quest -> quest.chapter().index());

    /** @param choice offered, or hidden where the game goes on without asking */
    private record Turn(String choice, int turn) {}

    private record Begin(List<Turn> turns) {}

    /**
     * @param earlierQuest the one that leads to this quest, with this answer
     * @param never        this outcome waits for something that the game does not have
     * @param possible     how many outcomes the answer can have
     */
    private record StateRow(String quest, String state, int answer, int outcome, @Nullable String earlierQuest, @Nullable Integer earlierAnswer,
                            boolean never, int possible) {}

    /**
     * What puts an empire into a state.
     *
     * @param answer in the quest, in the order of the game
     */
    record Opening(int chapter, int index, int answer, int outcome, Stance.Opening toPage) {
        static final Comparator<Opening> IN_ORDER = Comparator.comparing(Opening::chapter).thenComparing(Opening::index)
                .thenComparing(Opening::answer).thenComparing(Opening::outcome);
    }

    private final NamesWithoutPage names;
    private final BadRecords bad;
    private final QuestFlows quests;
    private final Map<String, Begin> begins;
    private final Map<String, Map<String, String>> beginLinks;
    private final Map<String, List<StateRow>> byState;

    StoryReader(Export export, QuestFlows quests, NamesWithoutPage names) {
        this.names = names;
        this.quests = quests;
        bad = export.bad();
        begins = export.field("questStarts", Begin.class);
        beginLinks = export.links("questStarts");
        byState = export.sql(STATES).query(StateRow.class).stream().filter(row -> reachable(row.quest).isPresent())
                .collect(groupingBy(StateRow::state));
        List<StateRow> ways = byState.values().stream().flatMap(List::stream).toList();
        bad.reportIfNone("answer that leads to a stance", ways.stream().filter(way -> answerTo(way).isPresent()));
        bad.reportIfNone("way to a stance that can never come", ways.stream().filter(StateRow::never));
        bad.reportIfNone("quest that belongs to a tutorial or another scenario",
                quests.reachable().filter(quest -> quest.flow().story().scenario() != null));
    }

    /** @param traits the paths of what the faction begins with; its affinity says how the story begins */
    Story storyOf(Ref faction, List<String> traits) {
        String line = firstOf(traits).map(quest -> quest.flow().story().line())
                .orElseThrow(() -> new IllegalStateException("has a story without a line of quests"));
        List<Quest> sideQuests = quests.reachable().filter(quest -> isASideQuest(quest, faction, line)).toList();
        return new Story(startsOf(traits), chapters(line), onePerName(sideQuests));
    }

    /** The quest with which the story begins. */
    Optional<Quest> firstOf(List<String> traits) {
        return affinityOf(traits).map(affinity -> beginLinks.get(affinity).get("$.quest")).flatMap(this::reachable);
    }

    List<Start> startsOf(List<String> traits) {
        return affinityOf(traits).map(this::starts).orElseThrow(() -> new IllegalStateException("does not say how its story begins"));
    }

    private Optional<String> affinityOf(List<String> traits) {
        return traits.stream().filter(begins::containsKey).filter(beginLinks::containsKey).findFirst();
    }

    private List<Start> starts(String affinity) {
        List<Turn> turns = begins.get(affinity).turns;
        Map<String, String> speeds = beginLinks.get(affinity);
        return IntStream.range(0, turns.size()).filter(index -> turns.get(index).choice.equals("offered"))
                .mapToObj(index -> new Start(names.name(speeds.get("$.turns[" + index + "].speed")), turns.get(index).turn)).toList();
    }

    private List<Chapter> chapters(String line) {
        return quests.reachable().filter(quest -> line.equals(quest.flow().story().line())).filter(this::hasAChapter).sorted(IN_ORDER)
                .collect(groupingBy(quest -> quest.chapter().number(), TreeMap::new, toList())).entrySet().stream()
                .map(chapter -> new Chapter(chapter.getKey(), stepsOf(chapter.getValue()))).toList();
    }

    /** A chapter can have several branches. One that another leads to comes after it, and of those that nothing here leads to only one comes. */
    private List<List<Ref>> stepsOf(List<Quest> chapter) {
        Map<String, List<Quest>> branches = chapter.stream().collect(groupingBy(quest -> quest.chapter().chapter(), LinkedHashMap::new, toList()));
        var steps = new ArrayList<List<Ref>>();
        while (!branches.isEmpty()) {
            List<List<Quest>> now = branches.values().stream()
                    .filter(branch -> branches.values().stream().noneMatch(other -> other != branch && leadsTo(other, branch))).toList();
            if (now.isEmpty()) {
                throw new IllegalStateException("has a chapter that leads back to itself: " + branches.keySet());
            }
            steps.add(onePerName(now.stream().flatMap(List::stream).toList()));
            branches.values().removeAll(now);
        }
        return steps;
    }

    private boolean leadsTo(List<Quest> from, List<Quest> to) {
        return from.stream().flatMap(quest -> quests.after(quest).stream()).anyMatch(to::contains);
    }

    private boolean hasAChapter(Quest quest) {
        return bad.leaveOutIfBad(quest.path(), "quest of a story", quest::chapter).isPresent();
    }

    /** The steps of a story have a name together. */
    private static List<Ref> onePerName(List<Quest> quests) {
        var known = new HashSet<String>();
        return quests.stream().map(Quest::ref).filter(ref -> known.add(ref.name())).toList();
    }

    private boolean isASideQuest(Quest quest, Ref faction, String line) {
        QuestFlow.Tale story = quest.flow().story();
        return List.of(faction.key()).equals(story.factions()) && !line.equals(story.line()) && story.scenario() == null
                && !quests.comesOnlyAfterAFailure(quest.path());
    }

    private Optional<Quest> reachable(String path) {
        return quests.find(path).filter(Quest::reachable);
    }

    /** The keys of the factions that can get this quest. */
    List<String> factionsOf(String quest) {
        return reachable(quest).map(found -> found.flow().story().factions()).orElse(List.of());
    }

    List<Ref> questsOf(Ref minorFaction) {
        return onePerName(quests.reachable().filter(quest -> minorFaction.key().equals(quest.flow().story().minorFaction())).toList());
    }

    /** What puts the empire into this state, in the order of the story. */
    List<Opening> openingsOf(String state) {
        return byState.getOrDefault(state, List.of()).stream().filter(row -> !row.never)
                .map(row -> opening(row, reachable(row.quest).orElseThrow())).sorted(Opening.IN_ORDER).toList();
    }

    /** The story has a place for this state, and no player can get there. That is no gap in the file. */
    boolean neverLeadsTo(String state) {
        return byState.containsKey(state) && byState.get(state).stream().allMatch(StateRow::never);
    }

    private Optional<String> answerTo(StateRow row) {
        return quests.words(row.quest, row.answer)
                .or(() -> row.earlierAnswer == null ? Optional.empty() : quests.words(row.earlierQuest, row.earlierAnswer));
    }

    private Opening opening(StateRow row, Quest quest) {
        return new Opening(quest.chapter().number(), quest.chapter().index(), row.answer, row.outcome,
                new Stance.Opening(quest.ref(), answerTo(row), row.possible > 1));
    }
}
