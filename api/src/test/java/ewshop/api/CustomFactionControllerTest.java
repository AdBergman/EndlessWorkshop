package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class CustomFactionControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForIt() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/custom-faction").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("customFaction", "CustomFactionAnswer", "factionTypes", json);
    }

    /** The groups of a faction come last. */
    @Test
    void theTraitsStandInTheGroupsOfTheGame() {
        assertThat(JsonPath.<Integer>read(json, "$.points")).isEqualTo(60);
        assertThat(this.<String>all("$.groups[*].title")).containsExactly("Kitchen", "School", "Kindred - Owl court", "Kindred - Reed Folk");
        assertThat(this.<String>all("$.groups[*].faction.name")).containsExactly("Owl Court", "Reed Folk");
        assertThat(this.<String>all("$.groups[0].traits[*].trait.ref.name")).containsExactly("Anything Goes", "Heavy Boots", "No Lamps");
        assertThat(this.<Integer>all("$.groups[0].traits[*].points")).containsExactly(15, 5, -5);
        assertThat(this.<String>all("$.forTheComputer[*].name")).containsExactly("Sleepy");
    }

    /** The game writes "- 2 Songs", and leaves out for whom. What the other line counts, the effect knows better. */
    @Test
    void aTraitSaysWhatItsEffectDoes() {
        assertThat(this.<String>all(trait("Heavy Boots") + ".trait.effects[*].text[*].text"))
                .containsExactly("-2 Songs on Dancers", "+4 Moss per Neighbour", "Ladders at most 2");
        assertThat(this.<Boolean>all(trait("Heavy Boots") + ".trait.effects[*].notInTooltip")).containsExactly(true);
        assertThat(this.<String>all(trait("Heavy Boots") + ".trait.effects[*].really.amount")).containsExactly("+4 Moss per open Window");
    }

    @Test
    void aTraitThatOnlySaysThatItClosesSomethingNamesTheAffinityThatDoes() {
        assertThat(this.<String>all(trait("Heavy Boots") + ".onlySaid[*].words")).containsExactly("Unable to build Lamp Post");
        assertThat(this.<String>all(trait("Heavy Boots") + ".onlySaid[*].closedFor[*].name")).containsExactly("Reed Folk");
    }

    @Test
    void aTraitSaysWhatItsTechnologyBrings() {
        assertThat(this.<String>all(trait("Rope at Once") + ".technology.unlocks[*].name")).containsExactly("Soup Kitchen", "Dim the Lamps");
    }

    /** What the quest of a faction has to do for the seat, nobody has to do here. */
    @Test
    void aSeatInTheCouncilSaysWhenItOpens() {
        assertThat(this.<String>all(trait("A Chair at the Top") + ".trait.effects[*].text[*].text"))
                .containsExactly("It opens once you have two lamps.");
    }

    /** Only one side says it. */
    @Test
    void twoTraitsThatCannotGoTogetherNameEachOther() {
        assertThat(this.<String>all(trait("No Lamps") + ".notWith[*].name")).containsExactly("Rope at Once");
        assertThat(this.<String>all(trait("Rope at Once") + ".notWith[*].name")).containsExactly("No Lamps");
    }

    @Test
    void anAffinityThatCannotHaveATraitSaysWhy() {
        assertThat(this.<String>all(trait("Rope at Once") + ".notWithAffinity[*].affinity.name")).containsExactly("Reed Folk");
        assertThat(this.<String>all(trait("Rope at Once") + ".notWithAffinity[*].why")).containsExactly("later");
        assertThat(this.<Integer>all(trait("Rope at Once") + ".notWithAffinity[*].era")).containsExactly(1);
        assertThat(this.<String>all(trait("Twin Mirrors") + ".notWithAffinity[*].why")).containsExactly("never");
        assertThat(this.<String>all(trait("Borrowed Stare") + ".notWithAffinity[*].why")).containsExactly("alreadyYours");
        assertThat(this.<String>all(trait("No Lamps") + ".notWithAffinity[*].why")).containsExactly("forbidden");
        assertThat(this.<String>all(trait("Rushes") + ".onlyWith[*].name")).containsExactly("Reed Folk");
    }

    /** A thing that comes back under the same name is not closed. */
    @Test
    void aTraitSaysWhatItCloses() {
        assertThat(this.<String>all(trait("No Lamps") + ".closes[*].thing.name")).containsExactlyInAnyOrder("Lamp Post", "Soup Kitchen");
        assertThat(this.<String>all(trait("No Lamps") + ".trait.gives[*].name")).isEmpty();
        assertThat(this.<String>all(trait("Heavy Boots") + ".closes[*].thing.name")).isEmpty();
    }

    /** A trait for custom factions can stand for one with another key. */
    @Test
    void aTraitSaysWhichFactionBeginsWithIt() {
        assertThat(this.<String>all(trait("Borrowed Stare") + ".factions[*].name")).containsExactly("Owl Court");
        assertThat(this.<String>all(trait("Rope at Once") + ".factions[*].name")).isEmpty();
    }

    @Test
    void anAffinityHasItsPriceASentenceAndWhatComesWithIt() {
        assertThat(this.<String>all("$.affinities[*].faction.name")).containsExactly("Lantern Guild", "Owl Court", "Reed Folk");
        assertThat(this.<Integer>all("$.affinities[*].points")).containsExactly(20, 15, 10);
        assertThat(this.<String>all("$.affinities[0].text[*].text")).containsExactly("Lantern Guild keeps the ", "Flame light on.");
        assertThat(this.<String>all("$.affinities[1].brings[*].name")).containsExactly("Stare");
    }

    @Test
    void theUnitsAndTheBattleAffinitySayForWhomTheyAre() {
        assertThat(this.<String>all("$.rosters[*].ref.name")).containsExactly("Lamp Crew", "Bird Crew");
        assertThat(this.<String>all("$.rosters[0].notFor[*].name")).containsExactly("Reed Folk");
        assertThat(this.<String>all("$.rosters[1].onlyFor[*].name")).containsExactly("Reed Folk");
        assertThat(this.<String>all("$.battleAffinities[*].trait.ref.name")).containsExactly("Night Eyes", "Late Prize");
        assertThat(this.<String>all("$.battleAffinities[*].faction.name")).containsExactly("Lantern Guild");
    }

    @Test
    void thePeoplesAndTheLeadersThatAPlayerCanChooseSayWhoseTheyAre() {
        assertThat(this.<String>all("$.peoples[*].ref.name")).containsExactly("Wicks", "Toads");
        assertThat(this.<String>all("$.peoples[*].faction.name")).containsExactly("Lantern Guild", "Marsh Choir");
        assertThat(this.<Integer>all("$.peoples[*].points")).containsExactly(0, 0);
        assertThat(this.<String>all("$.leaders[*].name")).containsExactly("Keeper Oda", "Old Rushes");
        assertThat(this.<String>all("$.leaders[*].faction.name")).containsExactly("Lantern Guild", "Reed Folk");
    }

    @Test
    void theRestIsSaidInOneWord() {
        assertThat(this.<String>all("$.noQuests[*].text")).containsExactly("Nobody tells a story about you.");
    }

    private static String trait(String name) {
        return "$.groups[*].traits[?(@.trait.ref.name == '" + name + "')]";
    }

    private <T> List<T> all(String path) {
        return JsonPath.read(json, path);
    }
}
