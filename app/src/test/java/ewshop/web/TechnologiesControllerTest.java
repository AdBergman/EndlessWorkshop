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
        AnswerFile.isUpToDate("technologies", "TechnologiesAnswer", "technologyTypes", json);
    }

    @Test
    void anUnlockSaysWhatThePlayerMayDoWithIt() {
        assertThat(names("Tech_Rope", "$.unlocks[*].opens")).containsExactly("build", "conversion", "action");
        assertThat(names("Tech_Rope", "$.unlocks[*].thing.name")).containsExactly("Soup Kitchen", "Dim the Lamps");
        assertThat(names("Tech_Rope", "$.unlocks[*].name")).containsExactly("Wax Works");
        assertThat(names("Tech_Lens", "$.unlocks[*].opens")).containsExactly("evolution");
    }

    @Test
    void aTechnologyNamesWhatMakesResearchCheaperItselfOrWhatItOpens() {
        assertThat(names("Tech_Rope", "$.makesResearchCheaper[*].name")).containsExactly("Soup Kitchen");
        assertThat(names("Tech_Mirror", "$.makesResearchCheaper[*].name")).containsExactly("Twin Mirror");
        assertThat(names("Tech_Lens", "$.makesResearchCheaper[*].name")).isEmpty();
    }

    @Test
    void thePriceBelongsToTheTechnologyAndNotToItsEra() {
        assertThat(JsonPath.<List<List<Integer>>>read(json, "$.priceLists"))
                .containsExactly(List.of(12, 13, 17, 24), List.of(31, 36, 44, 57), List.of(70, 77, 91, 118));
        assertThat(technology("Tech_Lens")).containsEntry("era", 2).containsEntry("priceList", 1).containsEntry("lowestPrice", 44);
        assertThat(technology("Tech_Mirror")).containsEntry("era", 3).containsEntry("priceList", 1).containsEntry("lowestPrice", 57);
    }

    /** Everybody begins with Rope, so nobody ever pays 12. */
    @Test
    void theTechnologiesFromTheStartCountForTheFirstPrice() {
        assertThat(technology("Tech_Rope")).containsEntry("era", 1).containsEntry("priceList", 0).containsEntry("lowestPrice", 13);
    }

    @Test
    void anEraSaysWhatItBringsAndToWhom() {
        assertThat(JsonPath.<Object>read(json, "$.eras[*].brings[*].thing.name").toString()).isEqualTo("[\"Longer Evenings\",\"Heron\",\"Loud Nights\"]");
        assertThat(JsonPath.<List<Integer>>read(json, "$.eras[?(@.brings[0].thing.name == 'Longer Evenings')].era")).containsExactly(2);
        assertThat(JsonPath.<List<Object>>read(json, "$.eras[0].brings[0].onlyFor")).isEmpty();
        assertThat(JsonPath.<List<String>>read(json, "$.eras[1].brings[*].onlyFor[*].name")).containsExactly("Reed Folk", "Owl Court", "Reed Folk");
    }

    @Test
    void anEffectOfAnEraHasItsLinesAndAUnitHasThemOnItsOwnPage() {
        assertThat(JsonPath.<List<String>>read(json, "$.eras[1].brings[*].thing.kind")).containsExactly("unit", "eraEffect");
        assertThat(JsonPath.<List<Object>>read(json, "$.eras[1].brings[0].effects")).isEmpty();
        assertThat(JsonPath.<List<String>>read(json, "$.eras[1].brings[1].effects[*].text[0].text")).containsExactly("-1 Supper eaten", "+2 Songs");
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
    void aQuestSaysWhichAnswerBringsATechnology() {
        assertThat(names("Tech_Wick", "$.sources[*].answer")).containsExactly("Light a candle");
        assertThat(names("Tech_Owl", "$.sources[*].answer")).isEmpty();
    }

    @Test
    void aWayThatIsOnlyForFactionsPlayersMakeIsLeftOut() {
        assertThat(names("Tech_Rope", "$.onlyFor[*].name")).isEmpty();
        assertThat(names("Tech_Rope", "$.sources[*].from.name")).containsExactly("Afraid of the Dark", "Born with Rope");
        assertThat(names("Tech_Rope", "$.sources[*].onlyFor[*].name")).containsExactly("Reed Folk");
    }

    @Test
    void aKeyThatIsGoneHasTheNameThatItHad() {
        assertThat(site.get().uri("/api/game/technologies/dropped")).hasStatusOk().bodyJson()
                .extractingPath("$.Technology_Diplomacy_00").isEqualTo("Diplomat's Manse");
    }

    private Map<String, Object> technology(String key) {
        return JsonPath.<List<Map<String, Object>>>read(json, "$.technologies[?(@.ref.key == '" + key + "')]").getFirst();
    }

    private List<String> names(String key, String path) {
        return JsonPath.read(technology(key), path);
    }
}
