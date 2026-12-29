package ewshop.application.heading;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quest.Group;
import ewshop.domain.quest.Quests;
import ewshop.domain.quest.Stop;
import ewshop.domain.quest.Task;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class QuestHeadingsTest {
    private static final Ref REED = new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk");
    private static final Ref MARSH = new Ref(Kind.MINOR_FACTION, "Minor_Marsh", "Marsh Choir");

    private static Quest.QuestBuilder quest(String key, String name) {
        return Quest.builder().ref(ref(key, name)).reachable(true).group(Optional.empty()).place(Optional.empty()).minorFaction(Optional.empty())
                .answers(List.of());
    }

    private static Ref ref(String key, String name) {
        return new Ref(Kind.QUEST, key, name);
    }

    private static Quest step(String key, String name, int step, String... after) {
        return ofTheStory(key, name, step, after).build();
    }

    private static Quest.QuestBuilder ofTheStory(String key, String name, int step, String... after) {
        return quest(key, name).group(Optional.of(Group.STORY)).place(Optional.of(new Place(REED, 2, step, List.of(after), false)));
    }

    private static Quest awakening(String key, String next) {
        return quest(key, "The Bell").group(Optional.of(Group.AWAKENING)).factions(List.of(REED))
                .answers(List.of(new Answer(Optional.empty(), List.of(task("Ring the bell", next)), false, Optional.empty()))).build();
    }

    private static Task task(String objective, String next) {
        return Task.builder().objective(objective == null ? null : List.of(new Piece(Optional.of(objective), Optional.empty(), Optional.empty(), false, false)))
                .leadsTo(Optional.ofNullable(next).map(key -> new Stop(ref(key, "Next"), Optional.empty()))).build();
    }

    private static List<String> titles(Quest... quests) {
        var headings = new QuestHeadings(new Quests(List.of(quests), List.of(), List.of()));
        return Stream.of(quests).map(headings::of).map(Heading::title).map(title -> title.replace(" | Endless Legend 2", "")).toList();
    }

    private static String description(Answer... answers) {
        Quest quest = quest("Q", "Rope").answers(List.of(answers)).build();
        return new QuestHeadings(new Quests(List.of(quest), List.of(), List.of())).of(quest).description();
    }

    private static String ofEvent(String... answers) {
        List<Event.Choice> choices = Stream.of(answers)
                .map(word -> new Event.Choice(word, Optional.empty(), Optional.empty(), List.of(), List.of(), null, false, false)).toList();
        var event = new Event(new Ref(Kind.NARRATIVE_EVENT, "E", "Storm"), Event.Moment.TURN_BEGINS, List.of(), List.of(), List.of(), Optional.empty(), false,
                List.of(), choices, List.of(), List.of(), List.of());
        return new QuestHeadings(new Quests(List.of(), List.of(), List.of())).of(event).description();
    }

    private static Answer answer(String word, String... objectives) {
        return new Answer(Optional.ofNullable(word), Arrays.stream(objectives).map(objective -> task(objective, null)).toList(), false,
                Optional.empty());
    }

    @Test
    void aStepOfAStorySaysWhoseItIs() {
        assertThat(titles(step("A", "Rope", 1), step("B", "Knot", 2))).containsExactly("Rope · Reed Folk Quest", "Knot · Reed Folk Quest");
    }

    /** The steps of a chapter often share a name, and then sometimes their number, too. */
    @Test
    void stepsOfTheSameNameSayTheirChapterAndStepAndOnlyThenTheRoad() {
        assertThat(titles(step("A", "Rope", 1), step("B", "Rope", 2, "Cut", "Pull"), step("C", "Rope", 2, "Hold")))
                .containsExactly("Rope · Reed Folk, chapter 2, step 1", "Rope · Reed Folk, chapter 2, step 2, after Cut or Pull",
                        "Rope · Reed Folk, chapter 2, step 2, after Hold");
    }

    /** An old copy can have the name of steps of today. */
    @Test
    void anOldCopyIsNamedLikeTheOthers() {
        Quest old = quest("C", "Rope").reachable(false).factions(List.of(REED)).build();

        assertThat(titles(step("A", "Rope", 1), step("B", "Rope", 2), old)).endsWith("Rope · Reed Folk Quest");
    }

    @Test
    void outsideAStoryItIsWhatThePageCallsIt() {
        assertThat(titles(quest("A", "Rope").group(Optional.of(Group.VILLAGE)).minorFaction(Optional.of(MARSH)).build(),
                quest("B", "Knot").group(Optional.of(Group.CURIOSITY)).build(), quest("C", "Net").reachable(false).build()))
                .containsExactly("Rope · Marsh Choir Pacification Quest", "Knot · World Quest", "Net · Quest");
    }

    @Test
    void thoseThatFollowEachOtherAreCounted() {
        assertThat(titles(awakening("B", "C"), awakening("A", "B"), awakening("C", null)))
                .containsExactly("The Bell · Reed Folk Awakening Quest, step 2", "The Bell · Reed Folk Awakening Quest, step 1",
                        "The Bell · Reed Folk Awakening Quest, step 3");
        // Nobody knows which is which.
        assertThat(titles(awakening("A", null), awakening("B", null))).containsOnly("The Bell · Reed Folk Awakening Quest");
        assertThat(titles(awakening("A", "B"), awakening("B", "A"))).containsOnly("The Bell · Reed Folk Awakening Quest");
    }

    @Test
    void theDescriptionSaysWhatCanBeAnsweredAndNothingOfTheStory() {
        assertThat(description(answer("Search", "Dig"), answer("Build")))
                .isEqualTo("Choices: Search or Build. Objectives, rewards and the next step.");
        assertThat(description(answer("Wait!"))).isEqualTo("Choice: Wait! Objectives, rewards and the next step.");
        assertThat(description(answer(null, "Dig\nhere"))).isEqualTo("Objective: Dig here. Its reward and the next step.");
        assertThat(description(answer(null, "Dig", "Fish", "Dig"))).isEqualTo("One of 2 objectives: Dig; Fish. Their rewards and the next step.");
        assertThat(description(answer(null, (String) null))).isEqualTo("Quest: objective, reward and the next step.");
    }

    @Test
    void questsThatAskForTheSameSayWhereTheyStand() {
        Quest first = ofTheStory("A", "Rope", 1).answers(List.of(answer(null, "Dig"))).build();
        Quest second = ofTheStory("B", "Rope", 2).answers(List.of(answer(null, "Dig"))).build();
        Quest world = quest("C", "Net").group(Optional.of(Group.CURIOSITY)).answers(List.of(answer(null, "Dig"))).build();
        Quest another = quest("D", "Knot").group(Optional.of(Group.HERO)).answers(List.of(answer(null, "Dig"))).build();
        Quest alone = quest("E", "Bell").answers(List.of(answer(null, "Ring"))).build();
        var headings = new QuestHeadings(new Quests(List.of(first, second, world, another, alone), List.of(), List.of()));

        assertThat(Stream.of(first, second, world, another, alone).map(headings::of).map(Heading::description)).containsExactly(
                "Reed Folk, chapter 2, step 1. Objective: Dig. Its reward and the next step.",
                "Reed Folk, chapter 2, step 2. Objective: Dig. Its reward and the next step.",
                "Net, World Quest. Objective: Dig. Its reward and the next step.", "Knot, World Quest. Objective: Dig. Its reward and the next step.",
                "Objective: Ring. Its reward and the next step.");
    }

    @Test
    void anEventAsksForNothing() {
        assertThat(ofEvent("Hide", "Dance")).isEqualTo("Choices: Hide or Dance. The effects of each.");
        assertThat(ofEvent("Look up")).isEqualTo("Choice: Look up. Its effects.");
    }

    @Test
    void aLongDescriptionIsCutAtAWord() {
        assertThat(description(answer(null, "Dig ".repeat(60).strip()))).hasSizeLessThanOrEqualTo(Heading.MOST_LETTERS).endsWith("Dig…");
    }
}
