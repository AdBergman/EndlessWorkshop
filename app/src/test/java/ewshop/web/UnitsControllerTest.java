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
class UnitsControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForTheUnits() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/units").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("units", "UnitsAnswer", "unitTypes", json);
    }

    @Test
    void notKnownIsNullAndNoneIsAbsent() {
        assertThat(unit("Unit_Lighthouse")).containsEntry("combat", null).containsEntry("upkeep", 9);
        assertThat(unit("Unit_Beacon")).containsEntry("upkeep", null).containsKey("evolvesFrom");
        assertThat(unit("Unit_Drifter")).containsEntry("upkeep", 0).doesNotContainKeys("faction", "evolvesFrom", "era")
                .containsEntry("fromTheStart", false);
        assertThat(unit("Unit_Spark")).containsEntry("fromTheStart", true).doesNotContainKeys("era", "evolvesFrom");
    }

    @Test
    void theRulesOfAFightStandBesideTheUnits() {
        assertThat(JsonPath.<Map<String, Object>>read(json, "$.fight.strikingBack")).isEqualTo(Map.of("times", 2, "percent", 60));
        assertThat(JsonPath.<List<String>>read(json, "$.fight.classBonuses[*].against[*].name")).containsExactly("Torchbearer");
        assertThat(JsonPath.<List<String>>read(json, "$.fight.computer[*].name")).containsExactly("Dozing", "Awake", "As an Owl");
        assertThat(JsonPath.<Map<String, Object>>read(json, "$.fight.computer[1]")).doesNotContainKeys("yourUnits", "theirUnits");
    }

    @Test
    void aPriceNamesItsCurrencyAndTheEraFromWhichItHolds() {
        assertThat(costs("Unit_Spark")).containsExactly("recruit 100 Labour from Era 1", "recruit 170 Labour from Era 3");
        assertThat(costs("Unit_Heron")).containsExactly("recruit 150 Labour from Era 3", "recruit 240 Labour from Era 4");
        assertThat(costs("Unit_Beacon")).containsExactly("upgrade 350 Copper", "upgrade 5 Lamp Oil");
        assertThat(costs("Unit_Lighthouse")).containsExactly("upgrade 12 Moths");
        assertThat(costs("Unit_Drifter")).isEmpty();
    }

    @Test
    void anAbilityOfManyUnitsIsSentOnceAndOnlyIfTheGameListsIt() {
        assertThat(JsonPath.<List<String>>read(json, "$.abilities[*].ref.name")).containsExactly("Glow", "Hand Mirror", "Kindle", "Sudden Flash");
        assertThat(JsonPath.<List<String>>read(unit("Unit_Spark"), "$.abilities[*].name")).containsExactly("Kindle", "Sudden Flash", "Glow");
    }

    @Test
    void aUnitThatEveryAnswerOfAQuestBringsNeedsNone() {
        assertThat(JsonPath.<List<String>>read(json, "$.units[*].sources[?(@.from.key == 'Quest_Dark')].from.name")).containsOnlyOnce("Afraid of the Dark");
        assertThat(JsonPath.<List<String>>read(json, "$.units[*].sources[*].answer")).isEmpty();
    }

    @Test
    void anAbilityThatComesWithTheClassIsMarked() {
        assertThat(JsonPath.<List<String>>read(json, "$.abilities[?(@.ofClass == true)].ref.name")).containsExactly("Glow");
    }

    @Test
    void theDamageOfACriticalHitIsReadFromTheGamesOwnWords() {
        assertThat(JsonPath.<Integer>read(json, "$.criticalDamagePercent")).isEqualTo(140);
    }

    @Test
    void theClassOfManyUnitsIsSentOnceWithWhatItDoes() {
        assertThat(JsonPath.<List<String>>read(json, "$.classes[*].ref.name")).containsExactly("Torchbearer");
        assertThat(JsonPath.<List<String>>read(json, "$.classes[0].effects[*].text[0].text"))
                .containsExactly("When it is dark:", "Is seen from afar");
    }

    private Map<String, Object> unit(String key) {
        return JsonPath.<List<Map<String, Object>>>read(json, "$.units[?(@.ref.key == '" + key + "')]").getFirst();
    }

    private List<String> costs(String key) {
        return JsonPath.<List<Map<String, Object>>>read(unit(key), "$.costs").stream().map(cost ->
                cost.get("purpose") + " " + cost.get("amount") + " " + JsonPath.read(cost, "$.currency.name")
                        + (cost.containsKey("fromEra") ? " from Era " + cost.get("fromEra") : "")).toList();
    }
}
