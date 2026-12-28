package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Completeness;
import ewshop.core.EffectLine;
import ewshop.core.GameData;
import ewshop.core.Thing;
import ewshop.testing.TestGameFile;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class ThingReaderTest {
    private static GameData game;

    @BeforeAll
    static void read() {
        game = GameFile.read(TestGameFile.create());
    }

    @Test
    void theInsideOfTheGameHasNoPage() {
        assertThat(game.things().byKey()).doesNotContainKeys("Unit_Secret", "Status_Draft", "Status_Old", "Era_Unused", "Trait_Bribe", "Gauge_Oil",
                "Quest_Dark_Chapter", "GameFog");
    }

    @Test
    void whatNobodyCanGetOrTheGameDoesNotListKeepsAPageOnly() {
        assertThat(game.things().byKey().values()).filteredOn(thing -> !thing.listed()).extracting(thing -> thing.ref().key())
                .containsExactlyInAnyOrder("Hero_Nobody", "Ability_Upkeep", "Ability_Kindle_Part", "Story_Reed_Old", "Skill_Lost", "Tutorial_Reed",
                        "Rule_Mute", "Treaty_SharedVictory");
    }

    @Test
    void everyKindTheExportHasNoWordForGetsOne() {
        assertThat(game.things().byKey().values()).extracting(thing -> thing.ref().kind() + " " + thing.ref().name())
                .contains("majorFaction Lantern Guild", "unitClass Torchbearer", "resource Moths", "term Wick", "quest Afraid of the Dark");
    }

    @Test
    void theTextOfADeedHasItsNumber() {
        assertThat(EffectLine.words(thing("Deed_First").text().orElseThrow())).isEqualTo("Be the first to light 12 Beacons.");
    }

    @Test
    void aThingBelongsToTheOneFactionThatCanHaveIt() {
        assertThat(thing("Tech_Lens").faction().orElseThrow().name()).isEqualTo("Lantern Guild");
        assertThat(thing("Tech_Rope").faction()).isEmpty();
    }

    @Test
    void whatOnlyAQuestGivesBelongsToTheFactionThatGetsTheQuest() {
        assertThat(thing("Tech_Wick").faction().orElseThrow().name()).isEqualTo("Reed Folk");
    }

    @Test
    void nothingIsLeftOutAndNothingIsForgotten() {
        assertThat(game.leftOut()).isEmpty();
        assertThat(Completeness.missingIn(game)).isEmpty();
    }

    private static Thing thing(String key) {
        return game.things().find(key).orElseThrow();
    }
}
