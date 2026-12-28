package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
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
                  "hits": [{
                    "ref": {"kind": "resource", "key": "Resource_Oil", "name": "Lamp Oil"},
                    "line": "Light ×2 for each Lamp"
                  }]
                }""");
    }

    @Test
    void aQuestionIsNotNeeded() {
        assertThat(site.get().uri("/api/game/search")).hasStatusOk().bodyJson().isStrictlyEqualTo("{\"q\": \"\", \"hits\": []}");
        assertThat(site.get().uri("/api/game/search/quests")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {"q": "", "quests": {"found": 0, "hits": []}, "events": {"found": 0, "hits": []}}""");
    }

    @ParameterizedTest
    @ValueSource(strings = {"secret", "old status", "wickman", "second half", "never comes", "longest nap"})
    void whatAPlayerCannotMeetIsNotFound(String hidden) {
        assertThat(search(hidden)).hasStatusOk().bodyJson().extractingPath("$.hits").asArray().isEmpty();
    }

    private MvcTestResult search(String typed) {
        return site.get().uri("/api/game/search?q={typed}", typed).exchange();
    }
}
