package ewshop.application.search;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.search.QuestSearch.Hits;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.quest.EventRow;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.QuestRow;
import ewshop.domain.quest.Quests;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** In the invented game. */
class QuestSearchTest {
    private static final QuestSearch SEARCH = new QuestSearch(GameFile.read(TestGameFile.create()).quests());

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "bang drum          | Bang the Drum: name",
            "hit the drum       | Lights Out: answer 1: Hit the drum",
            "lights blow it     | Lights Out: answer 0: Blow it out",
            "look through       | Somebody Is There: task 0/1: Look through the window",
            "flame wicks        | Lights Out: task 0/0: Have at least 3 Flame Wicks for 1 turn"})
    void aQuestIsFoundByWhatStandsOnTheScreen(String typed, String expected) {
        assertThat(quests(typed)).first().isEqualTo(expected);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "storm hide         | The Long Storm: answer 0: Hide",
            "under the table    | The Long Storm: story 0: Under the table, all of you.",
            "dark down here     | The Long Storm: talk 0: It is dark down here.",
            "everybody looks    | The Long Storm: talk: It rumbles again, and now everybody looks at you."})
    void anEventIsFoundByWhatStandsOnTheScreen(String typed, String expected) {
        assertThat(events(typed)).containsExactly(expected);
    }

    /** The line has the name alone: the number can depend on the Era. */
    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "fishing rod        | The Long Storm: reward 0: Fishing Rod",
            "20 soup            | A Visit: reward 0: Soup",
            "songs              | A Visit: reward 0: \u22121 Songs"})
    void whatAnAnswerGivesOrTakesIsFound(String typed, String expected) {
        assertThat(events(typed)).first().isEqualTo(expected);
    }

    @Test
    void ofEquallyGoodHitsThoseForTheFactionOfThePlayerComeFirst() {
        assertThat(namesOfEvents("sulking", "")).containsExactly("A Visit", "The Long Storm");
        assertThat(namesOfEvents("sulking", "Faction_Lantern")).containsExactly("The Long Storm", "A Visit");
        assertThat(namesOfEvents("feed sulking", "Faction_Lantern")).isEmpty();
    }

    /** The file names no faction for the second quest of the village, and the first one is only for the Lantern Guild. */
    @Test
    void aQuestForWhoeverPlaysIsForEveryFaction() {
        assertThat(SEARCH.find("third voice", "Faction_Reed", 20).quests().hits()).extracting(hit -> hit.row().ref().key())
                .containsExactly("Quest_Marsh_2", "Quest_Marsh_1");
        assertThat(SEARCH.find("third voice", "Faction_Lantern", 20).quests().hits()).extracting(hit -> hit.row().ref().key())
                .containsExactly("Quest_Marsh_1", "Quest_Marsh_2");
    }

    @Test
    void onlyTheBestAreThereAndTheTrueNumber() {
        List<Quest> lamps = IntStream.range(0, 30).mapToObj(number -> Quest.builder().ref(new Ref(Kind.QUEST, "Lamp_" + number, "Lamp " + number))
                .reachable(number < 25).group(Optional.empty()).text(Optional.empty()).place(Optional.empty()).minorFaction(Optional.empty())
                .answers(List.of()).endsWhen(List.of()).opening(List.of()).talks(List.of()).build()).toList();

        Hits<QuestRow> hits = new QuestSearch(new Quests(lamps, List.of(), List.of())).find("lamp", "", 20).quests();

        assertThat(hits.found()).isEqualTo(25);
        assertThat(hits.hits()).hasSize(20);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "h", "nothing like it", "Look Up"})
    void whatIsNotThereIsNotFound(String typed) {
        assertThat(quests(typed)).isEmpty();
        assertThat(events(typed)).isEmpty();
    }

    private static List<String> quests(String typed) {
        return hits(SEARCH.find(typed, "", 20).quests(), QuestRow::ref);
    }

    private static List<String> events(String typed) {
        return hits(SEARCH.find(typed, "", 20).events(), EventRow::ref);
    }

    private static List<String> namesOfEvents(String typed, String faction) {
        return SEARCH.find(typed, faction, 20).events().hits().stream().map(hit -> hit.row().ref().name()).toList();
    }

    /** "Lights Out: task 0/1: Do this". */
    private static <T> List<String> hits(Hits<T> hits, Function<T, Ref> ref) {
        assertThat(hits.found()).isEqualTo(hits.hits().size());
        return hits.hits().stream().map(hit -> ref.apply(hit.row()).name() + ": " + hit.spot().in() + number(" ", hit.spot().answer())
                + number("/", hit.spot().task()) + hit.spot().line().map(line -> ": " + line).orElse("")).toList();
    }

    private static String number(String before, Optional<Integer> number) {
        return number.map(one -> before + one).orElse("");
    }
}
