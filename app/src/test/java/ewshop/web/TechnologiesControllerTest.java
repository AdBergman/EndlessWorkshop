package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class TechnologiesControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForTheTechnologies() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/technologies").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("technologies", "TechnologiesAnswer", json);
    }

    @Test
    void anUnlockSaysWhatThePlayerMayDoWithIt() {
        assertThat(names("Tech_Rope", "$.unlocks[*].opens")).containsExactly("build", "conversion", "action");
        assertThat(names("Tech_Rope", "$.unlocks[*].thing.name")).containsExactly("Soup Kitchen", "Dim the Lamps");
        assertThat(names("Tech_Rope", "$.unlocks[*].name")).containsExactly("Wax Works");
        assertThat(names("Tech_Lens", "$.unlocks[*].opens")).containsExactly("evolution");
    }

    @Test
    void thePriceBelongsToTheTechnologyAndNotToItsEra() {
        assertThat(JsonPath.<List<List<Integer>>>read(json, "$.priceLists"))
                .containsExactly(List.of(12, 13, 17, 24), List.of(31, 36, 44, 57), List.of(70, 77, 91, 118));
        assertThat(technology("Tech_Lens")).containsEntry("era", 2).containsEntry("priceList", 1).containsEntry("lowestPrice", 44);
        assertThat(technology("Tech_Mirror")).containsEntry("era", 3).containsEntry("priceList", 1).containsEntry("lowestPrice", 57);
    }

    @Test
    void aFieldHasTheNameThatPlayersSee() {
        assertThat(technology("Tech_Rope")).containsEntry("field", "Trade");
    }

    @Test
    void aQuestGivesATechnologyFinishedOrLetsAPlayerResearchIt() {
        assertThat(technology("Tech_Wick")).doesNotContainKeys("era", "priceList", "lowestPrice");
        assertThat(names("Tech_Wick", "$.onlyFor[*].name")).containsExactly("Reed Folk");

        assertThat(technology("Tech_Owl")).doesNotContainKeys("era", "lowestPrice").containsEntry("priceList", 2);
        assertThat(names("Tech_Owl", "$.onlyFor[*].name")).containsExactly("Lantern Guild");
        assertThat(names("Tech_Owl", "$.sources[*].opens")).containsExactly("research");
    }

    @Test
    void aWayThatIsOnlyForFactionsPlayersMakeIsLeftOut() {
        assertThat(names("Tech_Rope", "$.onlyFor[*].name")).isEmpty();
        assertThat(names("Tech_Rope", "$.sources[*].from.name")).containsExactly("Afraid of the Dark");
        assertThat(names("Tech_Rope", "$.sources[*].onlyFor[*].name")).containsExactly("Reed Folk");
    }

    private Map<String, Object> technology(String key) {
        return JsonPath.<List<Map<String, Object>>>read(json, "$.technologies[?(@.ref.key == '" + key + "')]").getFirst();
    }

    private List<String> names(String key, String path) {
        return JsonPath.read(technology(key), path);
    }
}
