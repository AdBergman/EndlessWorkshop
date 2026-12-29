package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.AnswerFile;
import ewshop.testing.ApiTest;
import java.io.IOException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@ApiTest
class SearchControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        MvcTestResult answer = search("light");
        assertThat(answer).hasStatusOk();
        AnswerFile.isUpToDate("search", "SearchAnswer", answer.getResponse().getContentAsString());
    }

    @Test
    void theFrontendHasTheAnswerForQuests() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/search/quests?q=marsh&faction=Faction_Reed").exchange();
        assertThat(answer).hasStatusOk();
        AnswerFile.isUpToDate("questSearch", "QuestSearchAnswer", "questSearchTypes", answer.getResponse().getContentAsString());
    }

    @Test
    void theAnswerRepeatsTheQuestionAsItWasTyped() {
        assertThat(search(" Lamp  OIL?")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "q": " Lamp  OIL?",
                  "all": 1,
                  "kinds": [{"kind": "resource", "count": 1}],
                  "hits": [{
                    "ref": {"kind": "resource", "key": "Resource_Oil", "name": "Lamp Oil"},
                    "line": "Light ×2 for each Lamp"
                  }]
                }""");
    }

    /** Every companion gives the Songs, so they tell a reader nothing. */
    @Test
    void aCompanionIsFoundWithWhatOnlyItGives() {
        assertThat(search("Humming")).bodyJson().extractingPath("$.hits[?(@.ref.kind=='partnerEffect')].line").asArray().containsExactly("+1 Warmth");
    }

    @Test
    void aQuestionIsNotNeeded() {
        assertThat(site.get().uri("/api/game/search")).hasStatusOk().bodyJson().isStrictlyEqualTo("{\"q\": \"\", \"all\": 0, \"kinds\": [], \"hits\": []}");
        assertThat(site.get().uri("/api/game/search/quests")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {"q": "", "quests": {"found": 0, "hits": []}, "events": {"found": 0, "hits": []}}""");
    }

    /** The button of an empire and the order of an army are one action, and a trait belongs to the only faction that begins with it. */
    @Test
    void theListOfAKindIsTheSearchWithoutAQuestion() {
        assertThat(site.get().uri("/api/game/search?kind=factionAction,action&from=1&most=2")).hasStatusOk().bodyJson().satisfies(json -> {
            assertThat(json).extractingPath("$.all").isEqualTo(5);
            assertThat(json).extractingPath("$.hits[*].ref.name").asArray().containsExactly("Hush", "Medal");
        });
        assertThat(site.get().uri("/api/game/search?q=first lights&kind=trait")).bodyJson()
                .extractingPath("$.hits[0].faction.name").isEqualTo("Lantern Guild");
    }

    /** Winning does not have it, and its entry says that it is not in the standard game. */
    @Test
    void aWayToWinOutsideTheStandardGameIsFound() {
        assertThat(search("longest nap")).bodyJson().extractingPath("$.hits[*].ref.key").asArray().containsExactly("Win_Nap");
    }

    /** Only quests of the Marsh Choir give it. */
    @Test
    void aTraitThatOnlyOneFactionGetsBelongsToIt() {
        assertThat(search("fasting")).bodyJson().extractingPath("$.hits[0].faction.name").isEqualTo("Marsh Choir");
    }

    /** What an empire thinks of another is a status for the file. */
    @Test
    void aReasonOfPublicOpinionIsNotAmongTheStatuses() {
        assertThat(site.get().uri("/api/game/search?kind=publicOpinion")).bodyJson().extractingPath("$.hits[*].ref.name").asArray()
                .containsExactly("Grudge", "Rumour");
        assertThat(site.get().uri("/api/game/search?kind=status")).bodyJson().extractingPath("$.hits[*].ref.name").asArray()
                .contains("Dazzled").doesNotContain("Rumour");
    }

    /** Two statuses can have one name, and only this tells them apart. */
    @Test
    void aStatusSaysWhoCanHaveIt() {
        assertThat(search("dazzled")).bodyJson().extractingPath("$.hits[0]").asMap().containsEntry("on", "unit").containsEntry("inBattle", true);
        assertThat(search("wide awake")).bodyJson().extractingPath("$.hits[0]").asMap()
                .containsEntry("on", "settlement").doesNotContainKey("inBattle");
        assertThat(search("lamp oil")).bodyJson().extractingPath("$.hits[0]").asMap().doesNotContainKeys("on", "inBattle");
    }

    /** It is a rule for every unit, but it never does anything. */
    @Test
    void aRuleOfBattleThatNeverHappensIsNotListed() {
        assertThat(site.get().uri("/api/game/search?kind=ability")).bodyJson().extractingPath("$.hits[*].ref.name").asArray()
                .contains("Fog").doesNotContain("Mute");
    }

    @ParameterizedTest
    @ValueSource(strings = {"secret", "old status", "wickman", "second half", "never comes"})
    void whatAPlayerCannotMeetIsNotFound(String hidden) {
        assertThat(search(hidden)).hasStatusOk().bodyJson().extractingPath("$.hits").asArray().isEmpty();
    }

    private MvcTestResult search(String typed) {
        return site.get().uri("/api/game/search?q={typed}", typed).exchange();
    }
}
