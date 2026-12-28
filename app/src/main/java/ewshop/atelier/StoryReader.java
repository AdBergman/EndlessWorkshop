package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Ref;
import ewshop.core.faction.Stance;
import ewshop.core.faction.Story;
import ewshop.core.faction.Story.Chapter;
import ewshop.core.faction.Story.Start;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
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

    /** From one quest to the next, by the choices or by how a step ends. */
    private static final String LEADS_TO = """
            SELECT DISTINCT path AS quest, to_path AS next FROM derived_links WHERE field = 'questFlow' AND place LIKE '$.choices[%].next'
            """;

    /**
     * @param line     of quests that follow each other
     * @param scenario it belongs to something like the tutorial
     */
    private record Tale(@Nullable String line, @Nullable List<String> factions, @Nullable String scenario, @Nullable String minorFaction) {}

    /** @param chapter several chapters can have the same number: the story goes on in one of them */
    private record Place(String chapter, int number, int index) {}

    private record Flow(Tale story, @Nullable Place chapter) {}

    private record Starting(@Nullable Boolean onlyAfterFailure) {}

    private record Way(String quest, String next) {}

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

    private record Quest(String path, Ref ref, Flow flow) {
        private static final Comparator<Quest> IN_ORDER = Comparator.comparing((Quest quest) -> quest.chapter().number)
                .thenComparing(quest -> quest.chapter().chapter).thenComparing(quest -> quest.chapter().index);

        Place chapter() {
            return Optional.ofNullable(flow.chapter).orElseThrow(() -> new IllegalStateException("does not say its chapter: " + path));
        }
    }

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
    private final QuestAnswers answers;
    private final BadRecords bad;
    /** Those that a player can reach. The file also has old copies, and pages of the journal that no quest leads to. */
    private final Map<String, Quest> quests = new TreeMap<>();
    private final Map<String, Starting> starting;
    private final Map<String, Begin> begins;
    private final Map<String, Map<String, String>> beginLinks;
    private final Map<String, List<StateRow>> byState;
    /** The paths of the quests that one leads to. */
    private final Map<String, Set<String>> next;

    StoryReader(Export export, Catalogue catalogue, NamesWithoutPage names, QuestAnswers answers) {
        this.names = names;
        this.answers = answers;
        bad = export.bad();
        starting = export.field("questStartReasons", Starting.class);
        export.field("questFlow", Flow.class).forEach((path, flow) -> catalogue.listedAt(path)
                .ifPresent(ref -> quests.put(path, new Quest(path, ref, flow))));
        begins = export.field("questStarts", Begin.class);
        beginLinks = export.links("questStarts");
        byState = export.sql(STATES).query(StateRow.class).stream().filter(row -> quests.containsKey(row.quest)).collect(groupingBy(StateRow::state));
        next = export.sql(LEADS_TO).query(Way.class).stream().collect(groupingBy(Way::quest, mapping(Way::next, toSet())));
        List<StateRow> ways = byState.values().stream().flatMap(List::stream).toList();
        bad.reportIfNone("answer that leads to a stance", ways.stream().filter(way -> answerTo(way).isPresent()));
        bad.reportIfNone("way to a stance that can never come", ways.stream().filter(StateRow::never));
        bad.reportIfNone("quest that belongs to a tutorial or another scenario",
                quests.values().stream().filter(quest -> quest.flow.story.scenario != null));
        bad.reportIfNone("quest that only comes after a failure", quests.keySet().stream().filter(this::comesOnlyAfterAFailure));
    }

    /** @param traits the paths of what the faction begins with; its affinity says how the story begins */
    Story storyOf(Ref faction, List<String> traits) {
        String affinity = traits.stream().filter(begins::containsKey).findFirst()
                .orElseThrow(() -> new IllegalStateException("does not say how its story begins"));
        String first = beginLinks.get(affinity).get("$.quest");
        String line = Optional.ofNullable(first).map(quests::get).map(quest -> quest.flow.story.line)
                .orElseThrow(() -> new IllegalStateException("has a story without a line of quests: " + first));
        List<Quest> sideQuests = quests.values().stream().filter(quest -> isASideQuest(quest, faction, line)).toList();
        return new Story(starts(affinity), chapters(line), onePerName(sideQuests));
    }

    private List<Start> starts(String affinity) {
        List<Turn> turns = begins.get(affinity).turns;
        Map<String, String> speeds = beginLinks.get(affinity);
        return IntStream.range(0, turns.size()).filter(index -> turns.get(index).choice.equals("offered"))
                .mapToObj(index -> new Start(names.name(speeds.get("$.turns[" + index + "].speed")), turns.get(index).turn)).toList();
    }

    private List<Chapter> chapters(String line) {
        return quests.values().stream().filter(quest -> line.equals(quest.flow.story.line)).filter(this::hasAChapter).sorted(Quest.IN_ORDER)
                .collect(groupingBy(quest -> quest.chapter().number, TreeMap::new, toList())).entrySet().stream()
                .map(chapter -> new Chapter(chapter.getKey(), stepsOf(chapter.getValue()))).toList();
    }

    /** A chapter can have several branches. One that another leads to comes after it, and of those that nothing here leads to only one comes. */
    private List<List<Ref>> stepsOf(List<Quest> chapter) {
        Map<String, List<Quest>> branches = chapter.stream().collect(groupingBy(quest -> quest.chapter().chapter, LinkedHashMap::new, toList()));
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
        return from.stream().flatMap(quest -> next.getOrDefault(quest.path, Set.of()).stream())
                .anyMatch(path -> to.stream().anyMatch(quest -> quest.path.equals(path)));
    }

    private boolean hasAChapter(Quest quest) {
        return bad.leaveOutIfBad(quest.path, "quest of a story", quest::chapter).isPresent();
    }

    /** The steps of a story have a name together. */
    private static List<Ref> onePerName(List<Quest> quests) {
        var known = new HashSet<String>();
        return quests.stream().map(Quest::ref).filter(ref -> known.add(ref.name())).toList();
    }

    private boolean isASideQuest(Quest quest, Ref faction, String line) {
        Tale story = quest.flow.story;
        return List.of(faction.key()).equals(story.factions) && !line.equals(story.line) && story.scenario == null
                && !comesOnlyAfterAFailure(quest.path);
    }

    private boolean comesOnlyAfterAFailure(String quest) {
        return starting.containsKey(quest) && Boolean.TRUE.equals(starting.get(quest).onlyAfterFailure);
    }

    /** The keys of the factions that can get this quest. */
    List<String> factionsOf(String quest) {
        return Optional.ofNullable(quests.get(quest)).map(found -> found.flow.story.factions).orElse(List.of());
    }

    List<Ref> questsOf(Ref minorFaction) {
        return onePerName(quests.values().stream().filter(quest -> minorFaction.key().equals(quest.flow.story.minorFaction)).toList());
    }

    /** What puts the empire into this state, in the order of the story. */
    List<Opening> openingsOf(String state) {
        return byState.getOrDefault(state, List.of()).stream().filter(row -> !row.never)
                .map(row -> opening(row, quests.get(row.quest))).sorted(Opening.IN_ORDER).toList();
    }

    /** The story has a place for this state, and no player can get there. That is no gap in the file. */
    boolean neverLeadsTo(String state) {
        return byState.containsKey(state) && byState.get(state).stream().allMatch(StateRow::never);
    }

    private Optional<String> answerTo(StateRow row) {
        return answers.words(row.quest, row.answer)
                .or(() -> row.earlierAnswer == null ? Optional.empty() : answers.words(row.earlierQuest, row.earlierAnswer));
    }

    private Opening opening(StateRow row, Quest quest) {
        return new Opening(quest.chapter().number, quest.chapter().index, row.answer, row.outcome,
                new Stance.Opening(quest.ref, answerTo(row), row.possible > 1));
    }
}
