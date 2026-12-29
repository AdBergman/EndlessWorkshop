package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.Map;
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
    void theFrontendHasTheAnswer() throws IOException {
        AnswerFile.isUpToDate("thingInTheFiles", "InTheFilesAnswer", "codexTypes", files("Status_Night_Shift").getResponse().getContentAsString());
    }

    /** Also what the words say with the same number, "+1,200 Yawns", and what the game hides: a mod changes the one like the other. */
    @Test
    void theFilesSayEverythingThatAThingChanges() {
        assertThat(files("Status_Night_Shift")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {"values": [
                  {"what": "Yawns", "how": "adds", "value": "1200"},
                  {"what": "Songs", "how": "addsAShare", "value": "-0.2"},
                  {"what": "Light", "how": "subtracts", "value": "0.5 × min((OwlCount - 1), LampCount)"},
                  {"what": "Naps", "how": "atLeast", "value": "LampCount"},
                  {"what": "Sleep", "how": "multiplies", "value": "0"}]}""");
        assertThat(files("Status_Dazzled")).hasStatus(404);
    }

    /** Or a reader would open something and find nothing in it. */
    @Test
    void aThingSaysWhetherTheFilesHaveMore() {
        assertThat(site.get().uri("/api/game/things/Status_Night_Shift")).bodyJson().extractingPath("$.inFiles").isEqualTo("values");
        assertThat(site.get().uri("/api/game/things/Resource_Oil")).bodyJson().extractingPath("$.inFiles").isEqualTo("onlyAskedFor");
        assertThat(site.get().uri("/api/game/things/Status_Dazzled")).bodyJson().doesNotHavePath("$.inFiles");
    }

    /** The record of the building has only the name of the other one. */
    @Test
    void whatABuildingAddsBesideSomethingNamesTheRecordThatHasIt() {
        assertThat(files("District_Post")).bodyJson().extractingPath("$.values").asArray()
                .contains(Map.of("what", "SoupPerValidTile", "how", "adds", "value", "2", "in", "Synergy_Bog"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Ability_Swing", "Skill_Swing"})
    void aHeroSkillHasTheNumbersOfTheAbilityThatItGives(String key) {
        assertThat(files(key)).bodyJson().extractingPath("$.values").asArray()
                .containsExactly(Map.of("what", "Flames", "how", "adds", "value", "2 × Determination"));
    }

    @Test
    void theRuleBehindAPriceAndARewardHasTheNamesOfTheFile() {
        assertThat(files("Story_Reed_1")).bodyJson().extractingPath("$.values").asArray().containsExactly(
                Map.of("what", "Rule_Copper", "how", "sets", "value", "25 + (75 × (EraLevel ^ 2)) - OwlCount"));
        assertThat(files("District_Post")).bodyJson().extractingPath("$.values").asArray()
                .contains(Map.of("what", "Modifier_Soup", "how", "multiplies", "value", "0.9"));
    }

    /** Its own page is for players, so what asks for it stands here. */
    @Test
    void whatAsksForAThingWithAPageStandsWithTheFiles() {
        assertThat(files("Resource_Oil")).bodyJson().extractingPath("$.askedForBy[*].by[*].by.key").asArray().contains("Story_Reed_2_Loud");
        assertThat(files("Hero_Pike")).bodyJson().extractingPath("$.askedForBy[*].words").asArray()
                .contains("If the Hero chosen by the quest is Old Pike");
    }

    /** An event, a quest and a treaty. The event also has an answer for whoever has the lens, and never offers it. Nor does the sun ever go out. */
    @Test
    void onlyAConditionThatCanHoldAsksForAThing() {
        assertThat(files("Tech_Lens")).bodyJson().extractingPath("$.askedForBy[*].words").asArray().containsExactly(
                "If you have not learned to hide yet", "Fails if you turn the light on", "If you have researched Lamp Lighting");
    }

    @Test
    void anUnknownKeyIsNotFound() {
        assertThat(files("Unit_Secret")).hasStatus(404);
        assertThat(preview("Unit_Secret")).hasStatus(404).hasContentType(MediaType.APPLICATION_PROBLEM_JSON).bodyJson()
                .extractingPath("$.detail").isEqualTo("The game data has nothing with this key.");
    }

    private MvcTestResult files(String key) {
        return site.get().uri("/api/game/things/{key}/files", key).exchange();
    }

    private MvcTestResult preview(String key) {
        return site.get().uri("/api/game/things/{key}/preview", key).exchange();
    }
}
