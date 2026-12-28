package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.assertj.core.api.InstanceOfAssertFactories;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class HeroesControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForTheHeroes() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/heroes").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("heroes", "HeroesAnswer", "heroTypes", json);
    }

    /** Old Wickman has a page, but nobody can get him. */
    @Test
    void theListHasTheHeroesThatAPlayerCanGet() {
        assertThat(all("$.heroes[*].ref.name")).containsExactly("Ember", "Old Pike");
        assertThat(all("$.heroes[*].faction.name")).containsExactly("Lantern Guild");
    }

    @Test
    void theNumbersStandWithAndWithoutWhatTheHeroWears() {
        assertThat(one("heroes", "Hero_Ember", "$.start")).isEqualTo(Map.of("health", 120, "damageMin", 10, "damageMax", 14, "defense", 0,
                "criticalChance", 0.05, "movement", 3, "might", 4, "determination", 5, "intuition", 3, "resilience", 2));
        assertThat(one("heroes", "Hero_Ember", "$.withGear")).asInstanceOf(InstanceOfAssertFactories.MAP)
                .containsEntry("health", 120).containsEntry("damageMax", 18).containsEntry("defense", 10).containsEntry("might", 6);
        assertThat(one("heroes", "Hero_Ember", "$.perLevel")).isEqualTo(Map.of("health", 8, "damage", 1));
        assertThat(names("heroes", "Hero_Ember", "$.gear[*].name")).containsExactly("Silver Snuffer");
    }

    @Test
    void whatHeroesShareStandsOnceWithWhatItDoes() {
        assertThat(names("heroes", "Hero_Ember", "$.traits[*].name")).containsExactly("Drowsy", "Warm Home");
        assertThat(all("$.traits[*].effects[*].text[0].text")).containsExactly("+1 Warmth", "This Hero is ", "+2 ");
        assertThat(names("heroes", "Hero_Ember", "$.abilities[*].name")).containsExactly("Blinding Glare", "Glow");
        assertThat(all("$.abilities[*].ref.name")).containsExactly("Blinding Glare", "Glow");
        assertThat(all("$.classes[*].name")).containsExactly("Fisher", "Lamplighter");
        assertThat(all("$.classes[*].text[*].text")).containsExactly("Stands in front, so that others see.");
    }

    @Test
    void aSeatHasTheNameThatPlayersSee() {
        assertThat(all("$.councilorEffects[*].seat")).containsExactly("Keeper of the Oil");
        assertThat(one("heroes", "Hero_Pike", "$.councilorEffect.name")).isEqualTo("Oil for All");
    }

    @Test
    void aLineOfATraitSaysWhatItGives() {
        assertThat(all("$.traits[?(@.ref.name == 'Warm Home')].effects[*].change.of[*]")).containsExactly("dust");
        assertThat(all("$.traits[?(@.ref.name == 'Drowsy')].effects[*].change.of[*]")).isEmpty();
    }

    /** Its tooltip only has the first of them. */
    @Test
    void aTraitSaysWhatTheHeroCannotHave() {
        assertThat(all("$.traits[?(@.ref.name == 'Drowsy')].effects[1].text[*].text"))
                .containsExactly("This Hero is ", "Drowsy", " and cannot have a Pillow.");
    }

    @Test
    void whatACouncilorGivesStandsAsNumbersToo() {
        assertThat(all("$.councilorEffects[*].yields[*].of")).containsExactly("dust");
        assertThat(JsonPath.<List<Integer>>read(json, "$.councilorEffects[*].yields[*].amount")).containsExactly(3);
        assertThat(all("$.councilorEffects[*].yields[*].districts[*].name")).containsExactly("Reed Torch");
        assertThat(all("$.councilorEffects[*].effects[*].change.how")).containsExactly("gives", "saves");
    }

    @Test
    void anAttributeIsExplainedInTheWordsOfTheGame() {
        assertThat(all("$.attributes[*].number")).containsExactly("might", "determination", "intuition", "resilience");
        assertThat(all("$.attributes[*].ref.name")).containsExactly("Strength", "Patience", "Wit", "Warmth");
        assertThat(all("$.attributes[2].text[*].text")).containsExactly("Gives 5% more stories.");
    }

    @Test
    void aTraitSaysWhetherTheNumbersOfItsHeroesHaveIt() {
        assertThat(all("$.traits[?(@.counted == true)].ref.name")).containsExactly("Drowsy");
    }

    @Test
    void whereTheGameHasOneAmountForTwoTheRightOnesStandBesideIt() {
        assertThat(all("$.attributes[?(@.really)].number")).containsExactly("might");
        assertThat(JsonPath.<Map<String, String>>read(json, "$.attributes[0].really"))
                .isEqualTo(Map.of("of", "Damage", "amount", "1 to the lowest and 2 to the highest per Strength"));
    }

    /** The quest that gives Ember is only there in a scenario. */
    @Test
    void aHeroCanComeFromTheDrawOrTheMarket() {
        assertThat(names("heroes", "Hero_Ember", "$.sources[*].way")).containsExactly("draw", "market", "startingArmy");
        assertThat(names("heroes", "Hero_Ember", "$.sources[*].from.name")).containsExactly("First Lights");
        assertThat(names("heroes", "Hero_Pike", "$.sources[*].from.name")).containsExactly("Afraid of the Dark");
    }

    @Test
    void aSkillThatNoHeroCanLearnIsLeftOut() {
        assertThat(all("$.skills[*].ref.name")).containsExactly("Idle Hum", "Lantern Swing", "Wide Swing");
        assertThat(all("$.trees[*].ref.name")).containsExactly("Tree of Lanterns", "Tree of Nets");
    }

    @Test
    void aSkillToUseSaysHowOftenAndHowFar() {
        assertThat(one("skills", "Skill_Swing", "$.active")).isEqualTo(Map.of("use", "Once in a battle", "range", 0,
                "tiles", 7, "around", true, "growsWith", List.of()));
        assertThat(one("skills", "Skill_Wide_Swing", "$.active")).isEqualTo(Map.of("use", "Twice in a battle", "tiles", 3, "growsWith", List.of()));
        assertThat(skill("Skill_Hum")).doesNotContainKey("active");
    }

    @Test
    void anAbilityToUseSaysTheSame() {
        assertThat(one("abilities", "Ability_Glare", "$.active")).isEqualTo(Map.of("use", "Once in a battle", "range", 2,
                "tiles", 1, "growsWith", List.of("determination", "intuition")));
        assertThat(entry("abilities", "Ability_Glow")).doesNotContainKey("active");
    }

    @Test
    void aSkillHasTheLinesOfTheAbilityItGives() {
        assertThat(names("skills", "Skill_Swing", "$.effects[*].text[0].text")).containsExactly(
                "When swinging:", "Gives Flames to everybody near: 2 per Patience + 1 per Wit", "Works once per Night");
        assertThat(names("skills", "Skill_Hum", "$.effects[*].text[0].text")).containsExactly("+1 Range on everybody");
    }

    @Test
    void aSkillNamesWhatItNeedsAndWhatReplacesIt() {
        assertThat(names("skills", "Skill_Wide_Swing", "$.needs[*].name")).containsExactly("Lantern Swing");
        assertThat(names("skills", "Skill_Swing", "$.replacedBy[*].name")).containsExactly("Wide Swing");
    }

    @Test
    void aTreeSaysWhoseItIsAndWhichLevelOpensWhat() {
        assertThat(one("trees", "Tree_Lantern", "$.faction.name")).isEqualTo("Lantern Guild");
        assertThat(one("trees", "Tree_Net", "$.heroClass")).isEqualTo("Fisher");
        assertThat(all("$.trees[*].type")).containsExactly("faction", "class");
        assertThat(JsonPath.<List<Integer>>read(skillTree("Tree_Net"), "$.levels[*].level")).containsExactly(0, 4);
        assertThat(names("trees", "Tree_Net", "$.levels[0].skills[*].name")).containsExactly("Idle Hum", "Lantern Swing");
        assertThat(names("trees", "Tree_Net", "$.levels[1].skills[*].name")).containsExactly("Wide Swing");
    }

    @Test
    void theHirePriceRisesWithTheHeroesHiredAndWithTheLevel() {
        assertThat(JsonPath.<List<List<Integer>>>read(json, "$.hirePrices")).containsExactly(List.of(10, 14, 18), List.of(40, 44, 48));
    }

    @Test
    void theRulesNameEverythingThatStartsAHeroDraft() {
        assertThat(all("$.rules.drafts[*].by.name")).containsExactly("Twin Mirror", "First Light");
        assertThat(JsonPath.<List<Object>>read(json, "$.rules.drafts[*].heroes")).containsExactly(
                Map.of("amount", 5, "fromLevel", 2, "toLevel", 4), Map.of("amount", 2, "fromLevel", 8, "toLevel", 8));
        assertThat(all("$.rules.drafts[*].text[*].text")).containsExactly("Be the first to light 12 Beacons.");
        assertThat(one("heroes", "Hero_Ember", "$.drawnWithPopulation")).isEqualTo(true);
        assertThat(entry("heroes", "Hero_Pike")).doesNotContainKey("drawnWithPopulation");
    }

    @Test
    void theRulesSayWhatAHeroFromTheMarketNeedsAndCosts() {
        assertThat(JsonPath.<String>read(json, "$.rules.mercenaries.needs.name")).isEqualTo("Lamp Post");
        assertThat(JsonPath.<Object>read(json, "$.rules.mercenaries.level")).isEqualTo(Map.of("first", 2, "more", 3));
        assertThat(JsonPath.<Object>read(json, "$.rules.mercenaries.upkeep")).isEqualTo(Map.of("first", 10, "more", 4));
        assertThat(JsonPath.<Integer>read(json, "$.rules.havenLevel")).isEqualTo(7);
    }

    @Test
    void theRulesSayWhoHasASeatInTheCouncilAndWhatOpensIt() {
        assertThat(all("$.rules.seats[*].name")).containsExactly("Seat of the Oil", "Seat of Dreams");
        assertThat(JsonPath.<List<Integer>>read(json, "$.rules.seats[*].monsoons")).containsExactly(2);
        assertThat(all("$.rules.seats[1].onlyFor[*].key")).containsExactly("Faction_Owl");
        assertThat(all("$.rules.seats[*].words")).containsExactly("It opens once 2 Monsoons have started.", "Only the Owl Court can have this seat.");
        assertThat(JsonPath.<Object>read(json, "$.rules.seatChange")).isEqualTo(Map.of("first", 15, "more", 25));
    }

    private List<String> all(String path) {
        return JsonPath.read(json, path);
    }

    private Map<String, Object> skill(String key) {
        return entry("skills", key);
    }

    private Map<String, Object> skillTree(String key) {
        return entry("trees", key);
    }

    private Object one(String list, String key, String path) {
        return JsonPath.read(entry(list, key), path);
    }

    private List<String> names(String list, String key, String path) {
        return JsonPath.read(entry(list, key), path);
    }

    private Map<String, Object> entry(String list, String key) {
        return JsonPath.<List<Map<String, Object>>>read(json, "$." + list + "[?(@.ref.key == '" + key + "')]").getFirst();
    }
}
