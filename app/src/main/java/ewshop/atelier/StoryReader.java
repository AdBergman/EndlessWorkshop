package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.core.Ref;
import ewshop.core.faction.Story;
import ewshop.core.faction.Story.Chapter;
import ewshop.core.faction.Story.Start;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.IntStream;
import org.jspecify.annotations.Nullable;

/** Reads the quests of the factions, as far as their pages name them. */
final class StoryReader {
    private static final String STATES = """
            SELECT path AS quest, place, to_path AS state FROM derived_links
            WHERE field = 'questFlow' AND to_category = 'EmpireFactionStateDefinition'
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

    /** @param choice offered, or hidden where the game goes on without asking */
    private record Turn(String choice, int turn) {}

    private record Begin(List<Turn> turns) {}

    private record StateRow(String quest, String place, String state) {}

    private record Quest(String path, Ref ref, Flow flow) {
        private static final Comparator<Quest> IN_ORDER = Comparator.comparing((Quest quest) -> quest.chapter().number)
                .thenComparing(quest -> quest.chapter().chapter).thenComparing(quest -> quest.chapter().index);

        Place chapter() {
            return Optional.ofNullable(flow.chapter).orElseThrow(() -> new IllegalStateException("does not say its chapter: " + path));
        }
    }

    /**
     * A quest that puts an empire into a state.
     *
     * @param place the choice in the quest, in the order of the game
     */
    record Opening(int chapter, int index, String place, Ref quest) {
        static final Comparator<Opening> IN_ORDER = Comparator.comparing(Opening::chapter).thenComparing(Opening::index)
                .thenComparing(Opening::place);
    }

    private final NamesWithoutPage names;
    private final BadRecords bad;
    /** Those that a player can reach. The file also has old copies, and pages of the journal that no quest leads to. */
    private final Map<String, Quest> quests = new TreeMap<>();
    private final Map<String, Starting> starting;
    private final Map<String, Begin> begins;
    private final Map<String, Map<String, String>> beginLinks;
    private final Map<String, List<StateRow>> byState;

    StoryReader(Export export, Catalogue catalogue, NamesWithoutPage names) {
        this.names = names;
        bad = export.bad();
        starting = export.field("questStartReasons", Starting.class);
        export.field("questFlow", Flow.class).forEach((path, flow) -> catalogue.listedAt(path)
                .ifPresent(ref -> quests.put(path, new Quest(path, ref, flow))));
        begins = export.field("questStarts", Begin.class);
        beginLinks = export.links("questStarts");
        byState = export.sql(STATES).query(StateRow.class).stream().collect(groupingBy(StateRow::state));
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
                .map(chapter -> new Chapter(chapter.getKey(), onePerName(chapter.getValue()))).toList();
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

    List<Ref> questsOf(Ref minorFaction) {
        return onePerName(quests.values().stream().filter(quest -> minorFaction.key().equals(quest.flow.story.minorFaction)).toList());
    }

    /** The quests with a choice that puts the empire into this state, in the order of the story. */
    List<Opening> openingsOf(String state) {
        return byState.getOrDefault(state, List.of()).stream().filter(row -> quests.containsKey(row.quest))
                .map(row -> opening(row, quests.get(row.quest))).sorted(Opening.IN_ORDER).toList();
    }

    private static Opening opening(StateRow row, Quest quest) {
        return new Opening(quest.chapter().number, quest.chapter().index, row.place, quest.ref);
    }
}
