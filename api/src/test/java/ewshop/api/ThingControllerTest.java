package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.hint.Hint;
import ewshop.application.hint.Hints;
import ewshop.domain.EffectLine;
import ewshop.testing.AnswerFile;
import ewshop.testing.ApiTest;
import java.io.IOException;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@ApiTest
class ThingControllerTest {
    @Autowired MockMvcTester site;
    @Autowired Hints hints;

    @Test
    void aTermIsExplainedInPiecesWithLinks() {
        assertThat(preview("GameDust")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "ref": {"kind": "term", "key": "GameDust", "name": "Copper"},
                  "is": "Word of the game",
                  "text": [
                    {"text": "Swept up by every "},
                    {"text": "wick", "link": {"kind": "term", "key": "BattleWick", "name": "Wick"}},
                    {"text": "."}
                  ],
                  "effects": []
                }""");
    }

    @Test
    void aCompanionSaysFirstWhatOnlyItGives() {
        assertThat(preview("Partner_Hum")).bodyJson().extractingPath("$.effects[*].text[0].text").asArray()
                .containsExactly("+1 Warmth", "This Hero is ", "+3 Songs");
    }

    @Test
    void theLinesOfAnAbilityComeFromItsTooltipWithoutTheUnfinishedOnes() {
        assertThat(preview("Ability_Glow")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "ref": {"kind": "ability", "key": "Ability_Glow", "name": "Glow"},
                  "is": "Passive Skill",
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

    /** Kind, what it does, and where it comes from. */
    @ParameterizedTest
    @CsvSource(delimiter = ';', quoteCharacter = '`', textBlock = """
            Tech_Lens;           Technology, Era 2; Lets a Spark become a Beacon|Unlocks [Hum]|Light ×2 for each Lamp|Light ×3 for each Lantern;
            Tech_Mirror;         Technology, Era 3; Gives 1 of 5 Heroes and Silver Snuffer.|Strangers offer to carry the lamp;
            Tech_Rope;           Technology, Era 1; Unlocks Soup Kitchen, Wax Works and Dim the Lamps.;
            Era_Heron;           Era effect, Era 3; Unlocks Heron.;
            Improvement_Soup;    Improvement, Era 1; -1 Supper eaten|+2 Songs; Needs the technology Rope.
            Improvement_Perch;   Improvement; Comes with 2 × Drifter.; Needs 6 Night Owls Population.
            District_Torch;      District; +3 Soup for each adjacent Pond or Deep Pond|+3 Moths cost on Reed Torch; Needs the quest Afraid of the Dark.
            District_Post_4;     District, a higher level of Lamp Post; ;
            Resource_Honey;      Luxury resource; As a Booster, for 6 turns:|-1 Supper eaten|+2 Songs; From the Honey Press.
            Resource_Oil;        Strategic resource; Light ×2 for each Lamp|Light ×3 for each Lantern;
            Equipment_Snuffer;   One-handed weapon, uncommon, for Lamplighters only; +10 Tin on Hero|+2 Strength; From the Hero Ember or the skill Lantern Swing.
            Notable_Candle;      Notable; In the Council:|+1 Songs|+1 Naps|+1 Moss|+1 Beds|+50% Soup consumption; From the quest Three Knocks.
            Status_Night_Shift;  Status, 5 turns; +1,200 Yawns|-20% Songs|-0.5 Light for each Owl with a Lamp|At least one Nap for each Lamp; From the ability Wide Hat.
            Status_Dazzled;      Negative status, in battle; While dazzled:|-2 Range; From the ability Sudden Flash.
            Status_Wide_Awake;   Status, 8 turns; +4 Songs|-2 Naps|+1 Yawns|+1 Moss|-1 Beds; From the ability Wide Hat, or one of 4 others.
            Ability_Hat;         Passive Skill; Brings Night Shift:|+1,200 Yawns|-20% Songs|-0.5 Light for each Owl with a Lamp|At least one Nap for each Lamp;
            Ability_Bully;       Passive Skill; Brings Dazzled, badly.;
            Skill_Wide_Swing;    Hero's skill, level 4; Reaches everybody|Wakes everybody;
            Attack_Poke;         Battle skill; ; Spark has it.
            Unit_Beacon;         Unit, Torchbearer, Era 2; ; From the technology Ground Lens.
            Minor_Marsh;         Minor faction, Gentle; In your empire:|+4 Songs;
            Quest_Dark;          Quest; You choose Light a candle or Go to bed.;
            Story_Reed_1;        Quest, Chapter 1; Have at least 3 Flame Wicks for 1 turn;
            Path_Bright;         Path to victory; It asks for:|Research 2 lenses.|Sing with a number of choirs of your neighbours. How many depends on the map and the number of empires.;
            Win_Nap;             Goal of a path, not in the standard game; ;
            Terrain_Bog;         Terrain; One LampBot|Two|Three|Four|Five;
            """)
    void aHintSaysWhatAThingIsAndDoesAndWhereItComesFrom(String key, String is, @Nullable String does, @Nullable String from) {
        Hint hint = hints.find(key).orElseThrow();

        assertThat(hint.is()).isEqualTo(is);
        assertThat(String.join("|", hint.effects().stream().map(line -> EffectLine.words(line.text())).toList())).isEqualTo(does == null ? "" : does);
        assertThat(hint.from()).isEqualTo(Optional.ofNullable(from));
    }

    /** "A small light" is the tale of a Spark. */
    @ParameterizedTest
    @ValueSource(strings = {"Unit_Spark", "Tech_Lens", "Equipment_Snuffer", "Hero_Ember", "Minor_Marsh", "Quest_Dark", "Notable_Candle"})
    void aHintNeverTellsATale(String key) {
        assertThat(hints.find(key).orElseThrow().text()).isEmpty();
    }

    @Test
    void theFrontendHasAHint() throws IOException {
        AnswerFile.isUpToDate("hint", "Preview", preview("Improvement_Soup").getResponse().getContentAsString());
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
