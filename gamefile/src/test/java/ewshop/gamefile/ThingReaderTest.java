package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Completeness;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.testing.TestGameFile;
import java.util.List;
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

    /** The lines of a Unit are for what is special about it, and the class has a line of its own there. */
    @Test
    void whatAClassGivesIsListedThoughNoUnitPrintsIt() {
        var file = TestGameFile.create();
        TestGameFile.change(file, """
                INSERT INTO edges (from_path, json_pointer, to_path)
                VALUES ('UnitClass_BaseClass/Class_Torch.json', '/OwnAbilityReferences/0/serializableElementName', 'UnitAbility/Ability_Upkeep.json')""");
        GameData changed = GameFile.read(file);

        assertThat(changed.things().find("Ability_Upkeep").orElseThrow().listed()).isTrue();
        assertThat(changed.units().units()).isNotEmpty().allSatisfy(unit ->
                assertThat(unit.abilities()).extracting(Ref::key).contains("Ability_Glow").doesNotContain("Ability_Upkeep"));
    }

    @Test
    void everyKindTheExportHasNoWordForGetsOne() {
        assertThat(game.things().byKey().values()).extracting(thing -> thing.ref().kind() + " " + thing.ref().name())
                .contains("majorFaction Lantern Guild", "unitClass Torchbearer", "resource Moths", "term Wick", "quest Afraid of the Dark");
    }

    /** Every companion gives the Songs. What only this one gives stands on its trait, or on its ability. */
    @Test
    void aCompanionSaysFirstWhatNoOtherOneGives() {
        assertThat(thing("Partner_Hum").effects()).extracting(EffectLine::words)
                .containsExactly("+1 Warmth", "This Hero is Drowsy and cannot have a Pillow.", "+3 Songs");
        List<EffectLine> ofItsAbility = thing("Ability_Kindle").effects();
        assertThat(ofItsAbility).isNotEmpty();
        assertThat(thing("Partner_Tap").effects()).startsWith(ofItsAbility.toArray(EffectLine[]::new)).hasSize(ofItsAbility.size() + 1)
                .last().extracting(EffectLine::words, EffectLine::under).containsExactly("+3 Songs", false);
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
