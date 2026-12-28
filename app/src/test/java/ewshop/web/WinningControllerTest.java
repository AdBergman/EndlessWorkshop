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
class WinningControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askHowToWin() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/winning").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("winning", "WinningAnswer", "winningTypes", json);
    }

    @Test
    void aPathSaysWhatItAsksForAndWhatItGives() {
        assertThat(this.<List<String>>read("$.paths[*].conditions[*].ref.name"))
                .containsExactly("Clear Sight", "Good Company", "Full House", "Torchlight");
        assertThat(this.<List<String>>read("$.paths[1].conditions[0].text[*].text")).containsExactly("Have 40 Owls.");
        assertThat(this.<List<String>>read("$.paths[0].gives[0].effects[*].text[*].text")).containsExactly("+3 Songs");
        assertThat(this.<List<String>>read("$.paths[1].gives[0].opens[*].name")).containsExactly("Reed Torch");
        assertThat(this.<Integer>read("$.turnsToHold")).isEqualTo(8);
    }

    @Test
    void aConditionNamesWhatCountsForIt() {
        assertThat(this.<List<String>>read("$.paths[0].conditions[0].technologies[*].name")).containsExactly("Ground Lens", "Twin Mirror");
        assertThat(this.<List<String>>read("$.paths[0].conditions[1].pacifying.cannotBribe[*].name")).containsExactly("Owl Court");
        assertThat(this.<List<Integer>>read("$.paths[1].conditions[1].monument.price[*].amount")).as("6 Moths for each of the 3").containsExactly(18);
    }

    @Test
    void aConditionNamesWhatOnlyOneFactionHasForIt() {
        assertThat(this.<List<String>>read("$.paths[0].conditions[1].pacifying.cheaper[*].change.by.name"))
                .containsExactly("Sweet Talk", "Twin Mirror", "Sweet Talk");
        assertThat(this.<List<String>>read("$.paths[0].conditions[1].pacifying.cheaper[*].way")).containsExactly("bribe", "bribe", "rebuilding");
    }

    @Test
    void aQuestCanAddATraitForAPath() {
        assertThat(this.<Map<String, Object>>read("$.paths[0].fromQuests[0]")).containsEntry("customFaction", false);
        assertThat(this.<List<String>>read("$.paths[0].fromQuests[*]['trait', 'quest'].name")).containsExactly("New Shoes", "A Long Evening");
        assertThat(this.<List<String>>read("$.paths[0].fromQuests[0].factions[*].name")).containsExactly("Lantern Guild");
        assertThat(this.<List<Object>>read("$.paths[1].fromQuests")).isEmpty();
    }

    @Test
    void aNumberThatDependsOnTheMapIsARuleBetweenTheWords() {
        assertThat(this.<Map<String, Object>>read("$.paths[0].conditions[1].byMap.rule")).isEqualTo(Map.of("share", 6, "plus", 1, "always", 0.75));
        assertThat(this.<List<String>>read("$.paths[0].conditions[1].text[*].text")).containsExactly("Sing with");
        assertThat(this.<List<String>>read("$.paths[0].conditions[1].byMap.unit[*].text")).containsExactly("choirs", " of your neighbours.");
    }

    @Test
    void theEventThatAsksForAPathSaysWhenItComesAndWhatTheOthersThink() {
        assertThat(this.<String>read("$.reckoning.event")).isEqualTo("The Owls Ask");
        assertThat(this.<Integer>read("$.reckoning.tidefall")).isEqualTo(2);
        assertThat(this.<List<String>>read("$.reckoning['onYourPath', 'onAnother'][*].text[*].text")).containsExactly("+4 Opinion", "-9 Opinion");
    }

    @Test
    void theOtherWaysAreThere() {
        assertThat(this.<List<String>>read("$.otherWays[*].name")).containsExactly("Last Light", "Until Morning");
        assertThat(this.<List<Boolean>>read("$.otherWays[*].atTheLastTurn")).containsExactly(false, true);
        assertThat(this.<String>read("$.sharedVictory.name")).isEqualTo("Shared Lamp");
    }

    /** The usual one first. The turns of a map that is drawn at the start are not known, which is not the same as none. */
    @Test
    void eachTypeOfMapHasItsTidefalls() {
        assertThat(this.<List<String>>read("$.maps[*].name")).containsExactly("One Lake", "Puddles", "Any");
        assertThat(this.<List<Integer>>read("$.maps[0].tidefalls[*].from")).containsExactly(10, 30, 90);
        assertThat(this.<Map<String, Object>>read("$.maps[2]")).containsEntry("tidefalls", null);
    }

    @Test
    void aDeedSaysWhenWhatAndWhatFor() {
        assertThat(this.<List<Integer>>read("$.deeds[*].tidefall")).containsExactly(1, 2);
        assertThat(this.<Map<String, Object>>read("$.deeds[0]")).containsEntry("protectorateSlots", 1)
                .containsEntry("heroes", Map.of("amount", 2, "fromLevel", 8, "toLevel", 8)).containsEntry("effects", List.of());
        assertThat(this.<List<String>>read("$.deeds[1].text[*].text")).containsExactly("Be the first to stay awake for 5 Nights.");
        assertThat(this.<List<String>>read("$.deeds[1].effects[*].text[*].text")).containsExactly("+1 Songs outside battle");
        assertThat(this.<Map<String, Object>>read("$.deeds[1]")).doesNotContainKeys("protectorateSlots", "heroes");
    }

    @Test
    void aDifficultySaysWhatTheComputerPlayersMayDo() {
        assertThat(this.<List<String>>read("$.difficulties[*].name")).containsExactly("Dozing", "Awake", "As an Owl");
        assertThat(this.<Map<String, Object>>read("$.difficulties[0]"))
                .containsEntry("peace", Map.of()).doesNotContainKeys("warFromTurn", "lessIndustry", "lessInfluence", "lessUpkeep")
                .containsEntry("technologies", 0).containsEntry("armies", 0.4)
                .containsEntry("yourUnits", Map.of("damage", 25, "health", 25, "experience", 40))
                .containsEntry("theirUnits", Map.of("damage", -15, "health", -15));
        assertThat(this.<Map<String, Object>>read("$.difficulties[1]"))
                .containsEntry("peace", Map.of("untilTurn", 20)).containsEntry("warFromTurn", 20).containsEntry("territories", 3)
                .doesNotContainKeys("technologies", "yourUnits", "theirUnits");
        assertThat(this.<Map<String, Object>>read("$.difficulties[2]")).doesNotContainKeys("peace", "technologies", "territories")
                .containsEntry("warFromTurn", 0).containsEntry("seesAll", true);
        assertThat(this.<Map<String, Object>>read("$.difficulties[2].theirUnits"))
                .isEqualTo(Map.of("damage", 4, "health", 5, "experience", 7, "eachTidefall", Map.of("damage", 2, "health", 6.5, "experience", 9)));
    }

    @Test
    void aDifficultySaysWhatTheCitiesOfTheComputerPlayersMakeAndPay() {
        assertThat(this.<Map<String, Object>>read("$.difficulties[2]")).containsEntry("lessIndustry", 20).containsEntry("lessInfluence", 30)
                .containsEntry("lessUpkeep", Map.of("percent", 2, "eachTidefall", 1.5));
        assertThat(this.<List<Integer>>read("$.difficulties[2].cities.industryAndDust.eras[*].percent")).containsExactly(20, 80, 640);
        assertThat(this.<List<Integer>>read("$.difficulties[2].cities.influence.eras[*].percent")).containsExactly(40, 160, 1280);
        assertThat(this.<Map<String, Object>>read("$.difficulties[2].cities")).doesNotContainKeys("science", "approval");
        assertThat(this.<List<Integer>>read("$.difficulties[0].cities.influence.eras[*].percent")).as("the same in every Era").containsExactly(-30, -30, -30);
        assertThat(this.<Map<String, Object>>read("$.difficulties[0].cities.influence")).doesNotContainKey("upToTerritories");
    }

    /** The others name a speed, or are a share of a price that does. */
    @Test
    void somePricesAreTheSameAtEverySpeed() {
        assertThat(this.<List<String>>read("$.fixedPrices[*].words")).containsExactly("To hold the pen for somebody costs 30 Influence.",
                "Whoever gives up pays for the ropes.", "To heal costs 3 Dust.", "A change costs 15 Dust, and then more.",
                "A Reed Torch costs 3 Copper to blow out, and 2 more for each one after the first, but never more than 9.");
        assertThat(this.<List<String>>read("$.fixedPrices[*].factions[*].name")).containsExactly("Reed Folk");
    }

    @Test
    void onlyTheSpeedsThatCanBeChosenAreThere() {
        assertThat(this.<List<String>>read("$.speeds[*].name")).containsExactly("Nap", "Night");
        assertThat(this.<Map<String, Object>>read("$.speeds[0]")).as("its text says the same").doesNotContainKey("describedTurn");
        assertThat(this.<Map<String, Object>>read("$.speeds[1]"))
                .containsEntry("lastTurn", 180).containsEntry("describedTurn", 200).containsEntry("prices", 1.5).containsEntry("tidefalls", 2)
                .containsEntry("hold", 1.25).containsEntry("turnsWithoutCapital", 12).containsEntry("turnsWithoutDust", 14);
    }

    private <T> T read(String place) {
        return JsonPath.read(json, place);
    }
}
