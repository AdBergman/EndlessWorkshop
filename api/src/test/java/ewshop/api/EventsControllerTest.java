package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** One event in a storm, and one of a Doomwraith. */
@SiteTest
class EventsControllerTest {
    private static final String STORM = "/Event_Storm";
    private static final String VISIT = "/Event_Visit";

    @Autowired MockMvcTester site;

    private String json(String address) throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/events" + address).exchange();
        assertThat(answer).hasStatusOk();
        return answer.getResponse().getContentAsString();
    }

    private <T> List<T> all(String address, String path) throws IOException {
        return JsonPath.read(json(address), path);
    }

    private <T> T one(String address, String path) throws IOException {
        return JsonPath.read(json(address), path);
    }

    @Test
    void theFrontendHasTheseAnswers() throws IOException {
        AnswerFile.isUpToDate("events", "EventsAnswer", "eventTypes", json(""));
        AnswerFile.isUpToDate("event", "EventAnswer", "eventTypes", json(STORM));
    }

    /** "Look Up" has a name and no window. */
    @Test
    void onlyWhatOpensAWindowIsAnEvent() throws IOException {
        assertThat(this.<String>all("", "$.events[*].ref.key")).containsExactly("Event_Visit", "Event_Storm");
        assertThat(site.get().uri("/api/game/events/Event_Clear")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(site.get().uri("/api/game/events/Unit_Heron")).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void anEventSaysWhatLetsItComeAndForWhom() throws IOException {
        assertThat(this.<String>all("", "$.events[*].moment")).containsExactly("doomwraith", "turnBegins");
        assertThat(this.<String>all(STORM, "$.notFor[*].name")).containsExactly("Owl Court");
        assertThat(this.<String>all(VISIT, "$.onlyFor[*].name")).containsExactly("Reed Folk");
        assertThat(this.<String>all(VISIT, "$.broughtBy[*].name")).containsExactly("Reed Folk");
        assertThat(this.<Boolean>one(STORM, "$.once")).isTrue();
        assertThat(json(VISIT)).doesNotContain("\"once\"", "\"comes\"");
    }

    /** That the empire is the player's own, and a mark that nobody sees, say nothing to him. */
    @Test
    void whatElseMustHoldStandsInWords() throws IOException {
        assertThat(this.<Integer>one(STORM, "$.comes.fromTurn")).isEqualTo(20);
        assertThat(this.<Map<String, Integer>>one(STORM, "$.comes.afterAnother")).isEqualTo(Map.of("least", 0, "most", 9));
        assertThat(this.<String>one(STORM, "$.comes.when"))
                .isEqualTo("with a councilor with an Oil effect, and something the file does not explain");
    }

    /**
     * What the event asks for already is not said again, and neither is what the game never looks at. The answer that nobody gets is not there. The
     * Reed Folk can never learn to hide.
     */
    @Test
    void anAnswerSaysWhenItIsOffered() throws IOException {
        assertThat(this.<String>all(STORM, "$.answers[*].word")).containsExactly("Hide", "Dance");
        assertThat(this.<String>one(STORM, "$.answers[0].when")).isEqualTo("if you have not learned to hide yet, with a table");
        assertThat(this.<String>all(STORM, "$.answers[0].notFor[*].name")).containsExactly("Lantern Guild", "Reed Folk");
        assertThat(this.<String>all(STORM, "$.answers[1]['when', 'notFor'][*]")).isEmpty();
    }

    /** The storm never comes to the Owl Court, and only the Owl Court could sit it out. */
    @Test
    void anAnswerForThoseWhomTheEventNeverComesToIsNobodys() throws IOException {
        assertThat(this.<String>all(STORM, "$.nobodys[*].word")).containsExactly("Sit in the dark");
        assertThat(this.<String>all(STORM, "$.nobodys[*].onlyFor[*].name")).containsExactly("Owl Court");
        assertThat(json("")).doesNotContain("Sit in the dark");
    }

    @Test
    void whatIsSaidStandsOnlyInTheEventItself() throws IOException {
        assertThat(this.<String>all(STORM, "$.answers[*].says")).containsExactly("Under the table, all of you.");
        assertThat(this.<String>all(STORM, "$.question[*].text[*].text")).containsExactly("It rumbles again, and now everybody looks at you.");
        assertThat(this.<Object>all(STORM, "$.opening[*]")).hasSize(2);
        assertThat(this.<String>all(STORM, "$.after[0][*].by.role")).containsExactly("councilor");
        assertThat(this.<Object>all(STORM, "$.after[1][*]")).isEmpty();
        assertThat(json("")).doesNotContain("\"says\"", "\"question\"", "\"after\"");
    }

    @Test
    void anAnswerSaysWhetherItGivesSomethingThatStaysOrTakesSomething() throws IOException {
        assertThat(this.<String>all(STORM, "$.answers[?(@.lasting)].word")).containsExactly("Hide");
        assertThat(this.<String>all(STORM, "$.answers[?(@.costs)].word")).containsExactly("Dance");
        assertThat(this.<String>all(STORM, "$.answers[1].gives.shown[*].sort")).containsExactly("status", "enemyArmy");
        assertThat(this.<Boolean>all(STORM, "$.answers[1].gives.shown[*].gain")).containsExactly(false, false);
    }

    /** The file calls the City or Camp that a Doomwraith reaches the settlement of the event, and any other as well. */
    @Test
    void aDoomwraithWorksWhereItsInfluenceIs() throws IOException {
        assertThat(this.<String>one(STORM, "$.answers[1].gives.shown[0].where")).isEqualTo("the settlement of the event");
        assertThat(this.<String>all(VISIT, "$.answers[0].gives.shown[:2].where"))
                .containsExactly("your capital", "the territory of your City or Camp under Doomwraith Influence");
    }

    @Test
    void aStatusSaysOnWhatItIsAlsoWhereTheFileHasOnlyTheNameOfTheEffect() throws IOException {
        assertThat(this.<String>all(VISIT, "$.answers[0].gives.shown[2:].where"))
                .containsExactly("all your Cities and Camps", "an army, which one: Not known");
    }

    @Test
    void foodIsWorthNothingToWhoNeverEats() throws IOException {
        assertThat(this.<String>all(VISIT, "$.answers[0].gives.shown[0].noUseFor[*].name")).containsExactly("Owl Court");
        assertThat(this.<Boolean>all(VISIT, "$.answers[0].gives.shown[*].gain")).containsOnly(false);
    }
}
