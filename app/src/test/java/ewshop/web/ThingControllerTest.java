package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class ThingControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void aTermIsExplainedInPiecesWithLinks() {
        assertThat(preview("GameDust")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "ref": {"kind": "term", "key": "GameDust", "name": "Copper"},
                  "text": [
                    {"text": "Swept up by every "},
                    {"text": "wick", "link": {"kind": "term", "key": "BattleWick", "name": "Wick"}},
                    {"text": "."}
                  ],
                  "effects": []
                }""");
    }

    @Test
    void theLinesOfAnAbilityComeFromItsTooltipWithoutTheUnfinishedOnes() {
        assertThat(preview("Ability_Glow")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "ref": {"kind": "ability", "key": "Ability_Glow", "name": "Glow"},
                  "effects": [
                    {"text": [{"text": "When it burns:"}]},
                    {"text": [
                      {"text": "Adds 3 "},
                      {"icon": "Flame", "text": " "},
                      {"text": "Flames", "link": {"kind": "term", "key": "BattleWick", "name": "Wick"}}
                    ], "under": true},
                    {"text": [{"text": "+2 "}, {"icon": "ColoredCoin", "text": "Copper per Turn"}]}
                  ]
                }""");
    }

    @ParameterizedTest
    @CsvSource({
            "Tech_Lens, Lets a Spark become a Beacon|Unlocks [Hum]|Light ×2 for each Lamp|Light ×3 for each Lantern",
            "Tech_Mirror, Strangers offer to carry the lamp",
            "Resource_Oil, Light ×2 for each Lamp|Light ×3 for each Lantern",
            "Ability_Kindle, +1 Range on everybody",
            "Improvement_Soup, -1 Supper eaten|+2 Songs",
            "Population_Owls, +2 Songs",
            "Ability_Hunter, +3 Speed",
            "Terrain_Bog, One LampBot|Two|Three|Four|Five"})
    void otherLinesComeFromTheThingItselfOrFromWhatItAppliesAndGives(String key, String lines) {
        assertThat(preview(key)).bodyJson().extractingPath("$.effects[*].text[0].text").asArray().containsExactly((Object[]) lines.split("\\|"));
    }

    @Test
    void whatEveryHeroHasSaysNothingAboutThisOne() {
        assertThat(preview("Hero_Nobody")).bodyJson().extractingPath("$.effects").asArray().isEmpty();
    }

    @ParameterizedTest
    @CsvSource({
            "District_Post_2,        District_Post_2, District_Post",
            "District_Post_4,        District_Post_4, District_Post",
            "District_OldPost,       District_Post,   District_Post",
            "District_Tier2_HeroDen, District_HeroDen, District_HeroDen"})
    void aHigherLevelAndAnOldKeyNameThePageThatOpensInTheirPlace(String key, String shown, String page) {
        assertThat(preview(key)).hasStatusOk().bodyJson().extractingPath("$.ref.key").isEqualTo(shown);
        assertThat(preview(key)).bodyJson().extractingPath("$.page.key").isEqualTo(page);
    }

    @ParameterizedTest
    @ValueSource(strings = {"District_Post", "Improvement_Soup", "Extractor_Honey", "Unit_Spark"})
    void whatHasAPageOpensItself(String key) {
        assertThat(preview(key)).hasStatusOk().bodyJson().doesNotHavePath("$.page");
    }

    @Test
    void anUnknownKeyIsNotFound() {
        assertThat(preview("Unit_Secret")).hasStatus(404).hasContentType(MediaType.APPLICATION_PROBLEM_JSON).bodyJson()
                .extractingPath("$.detail").isEqualTo("The game data has nothing with this key.");
    }

    private MvcTestResult preview(String key) {
        return site.get().uri("/api/game/things/{key}/preview", key).exchange();
    }
}
