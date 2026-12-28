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
class EquipmentControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForTheEquipment() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/equipment").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("equipment", "EquipmentAnswer", "equipmentTypes", json);
    }

    @Test
    void theItemsStandByName() {
        assertThat(all("$.items[*].ref.name")).containsExactly("Firefly", "Fishing Rod", "Silver Snuffer");
        assertThat(all("$.items[*].type")).containsExactly("pet", "bow", "oneHanded");
        assertThat(all("$.items[*].rarity")).containsExactly("common", "legendary", "uncommon");
    }

    @Test
    void theBonusIsWhatTheGameShows() {
        assertThat(item("Snuffer").get("bonus")).isEqualTo(Map.of("defense", 10, "might", 2));
        assertThat(item("Rod").get("bonus")).isEqualTo(Map.of());
    }

    @Test
    void theGameSaysWhatHoldsForWearingAndSelling() {
        assertThat(all("$.rules.wearing[*][0].text"))
                .containsExactly("Nobody changes hats on the road.", "Nobody changes hats in a battle.", "A hat does not go over a bandage.");
        assertThat(all("$.rules.selling[*][0].text")).containsExactly("Sell hats for ", "Hats are sold at a ");
        assertThat(all("$.rules.selling[1][*].link.key")).containsExactly("District_Post");
    }

    /** It has an ability that says no more than this. */
    @Test
    void onlyAWeaponHasARange() {
        assertThat(item("Rod")).containsEntry("range", 3);
        assertThat(item("Firefly")).doesNotContainKey("range");
    }

    @Test
    void aWeaponIsForOneClassAndAPetForAll() {
        assertThat(item("Snuffer")).containsEntry("heroClass", "Lamplighter");
        assertThat(item("Rod")).containsEntry("heroClass", "Fisher");
        assertThat(item("Firefly")).doesNotContainKey("heroClass");
    }

    @Test
    void whatCannotBeSoldIsNotTheSameAsAValueThatNobodyKnows() {
        assertThat(item("Snuffer").get("sale")).isEqualTo(Map.of("dust", 50));
        assertThat(JsonPath.<Map<String, Object>>read(item("Rod"), "$.sale")).containsEntry("dust", null);
        assertThat(item("Firefly")).doesNotContainKey("sale");
    }

    @Test
    void onlyWhatAnEmpireCanHaveOnceSaysSo() {
        assertThat(item("Firefly")).containsEntry("onePerEmpire", true);
        assertThat(item("Snuffer")).doesNotContainKey("onePerEmpire");
    }

    /** The game does not list the ability of the Rod among the others. It is all that the Rod does. */
    @Test
    void everyAbilityOfAnItemIsNamedAndExplainedOnce() {
        assertThat(names("Snuffer", "$.abilities[*].name")).containsExactly("Blinding Glare");
        assertThat(names("Rod", "$.abilities[*].key")).containsExactly("Ability_Upkeep");
        assertThat(all("$.abilities[*].ref.key")).containsExactlyInAnyOrder("Ability_Glare", "Ability_Upkeep");
    }

    /** A hero without a page says nothing to a player. An ability that a hero learns is known by its skill. */
    @Test
    void anItemNamesTheHeroWhoWearsItAndTheSkillThatMakesIt() {
        assertThat(names("Snuffer", "$.sources[*].way")).containsExactly("heroGear", "heroSkill");
        assertThat(names("Snuffer", "$.sources[*].from.key")).containsExactly("Hero_Ember", "Skill_Swing");
        assertThat(names("Firefly", "$.sources[*].way")).containsExactly("profile");
    }

    @Test
    void aWayThatGivesOneOfSeveralThingsSaysSo() {
        assertThat(names("Snuffer", "$.sources[?(@.oneOfSeveral == true)].way")).containsExactly("heroSkill");
        assertThat(names("Rod", "$.sources[?(@.oneOfSeveral == true)].way")).containsExactly("quest");
        assertThat(names("Snuffer", "$.sources[?(@.way == 'heroGear')].oneOfSeveral")).isEmpty();
    }

    @Test
    void aPlaceWithLootStandsOnceAndTheItemsNumberIt() {
        assertThat(all("$.loot[*].where")).containsExactly("questCuriosity", "curiosity", "fortress", "battle");
        assertThat(item("Rod").get("loot")).isEqualTo(List.of(0, 1));
        assertThat(item("Snuffer").get("loot")).isEqualTo(List.of(1, 2, 3));
        assertThat(item("Firefly").get("loot")).isEqualTo(List.of());
    }

    /** The Tin Thimble names the table of the Chest, but holds nothing. */
    @Test
    void aPlaceWithLootSaysWhatAPlayerLooksFor() {
        assertThat(all("$.loot[0].names")).containsExactly("Buried Chest");
        assertThat(all("$.loot[1].names")).containsExactly("Crate");
        assertThat(all("$.loot[2].names")).containsExactly("Old Cellar");
        assertThat(JsonPath.<Integer>read(json, "$.loot[2].dangerLevel")).isEqualTo(2);
        assertThat(all("$.loot[3].against[*].name")).containsExactly("Lantern Guild", "Marsh Choir");
        assertThat(all("$.loot[3].names")).containsExactly("Rats");
    }

    private List<String> all(String path) {
        return JsonPath.read(json, path);
    }

    private List<String> names(String item, String path) {
        return JsonPath.read(item(item), path);
    }

    private Map<String, Object> item(String key) {
        return JsonPath.<List<Map<String, Object>>>read(json, "$.items[?(@.ref.key == 'Equipment_" + key + "')]").getFirst();
    }
}
