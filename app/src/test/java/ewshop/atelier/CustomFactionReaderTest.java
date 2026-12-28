package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.faction.CustomFaction.Choice;
import ewshop.core.faction.CustomFaction.ShutOut;
import ewshop.core.faction.CustomFaction.Why;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class CustomFactionReaderTest {
    private static final String ONLY_FOR_OWLS = "{\"factions\": {\"Faction_Lantern\": false, \"Faction_Reed\": false, \"Faction_Owl\": true}}";

    private final Path file = TestGameFile.create();

    @Test
    void aFactionThatHasAnotherTechnologyOfThisNameResearchesItsOwn() {
        TestGameFile.change(file, "UPDATE texts SET text = 'Twin Mirror' WHERE text = 'Ground Lens'");
        makeItOnlyForOwls("Tech_Lens");

        assertThat(trait("Twin Mirrors").notWithAffinity()).extracting(ShutOut::why).containsExactly(Why.OWN_VERSION);
        assertThat(trait("Twin Mirrors").notWithAffinity()).extracting(ShutOut::era).containsExactly(Optional.of(2));
    }

    @Test
    void whatATraitClosesSaysWhichFewFactionsCouldHaveIt() {
        makeItOnlyForOwls("District_Post");

        assertThat(trait("No Lamps").closes()).filteredOn(one -> one.thing().name().equals("Lamp Post")).singleElement()
                .satisfies(one -> assertThat(one.onlyFor()).extracting(Ref::name).containsExactly("Owl Court"));
    }

    @Test
    void aTraitThatStandsForOneOfTheGameDoesTheSame() {
        assertThat(trait("Borrowed Stare").trait().effects()).extracting(EffectLine::words).contains("+1 Glare on Perches");
    }

    /** A sum is no sentence, and what a line says already is left out. */
    @Test
    void anAffinitySaysItsRulesInWords() {
        TestGameFile.change(file, """
                UPDATE derived_fields SET value = json_array(
                    json_object('kind', 'propertyEffect', 'key', 'Song', 'state', 'rule', 'text', 'Songs at Dusk at most 2'),
                    json_object('kind', 'propertyEffect', 'key', 'Raft', 'state', 'rule', 'text', 'Rafts at most 1'),
                    json_object('kind', 'propertyEffect', 'key', 'Count', 'state', 'rule', 'text', '+(Rafts - 1) Rafts above the cap'),
                    json_object('kind', 'propertyEffect', 'key', 'Moss', 'state', 'rule', 'text', '-1 Moss per Moss consumption on Beds'),
                    json_object('kind', 'propertyEffect', 'key', 'Reed', 'state', 'rendered', 'text', '+(1 ÷ 3) All Reeds become Paper at this rate.'),
                    json_object('kind', 'propertyEffect', 'key', 'Rope', 'state', 'unrendered',
                        'words', '×(1 + (the larger of 0 and Raft above the cap)) Rope on Rafts'))
                WHERE field = 'tooltipLines' AND path = 'Descriptor/Effect_Damp.json'""");

        assertThat(GameFile.read(file).customFaction().affinities()).filteredOn(one -> one.faction().name().equals("Reed Folk")).singleElement()
                .satisfies(one -> assertThat(one.effects()).extracting(EffectLine::words).containsExactly(
                        "The Reed Folk cannot shout.", "+2 Songs at Dusk", "All Reeds become Paper at this rate: 1 ÷ 3", "Rafts at most 1", "+100% Rope on Rafts for each Raft above the cap"));
    }

    private void makeItOnlyForOwls(String key) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE field = 'factionGate' AND path LIKE '%/' || ? || '.json'",
                ONLY_FOR_OWLS, key);
    }

    private Choice trait(String name) {
        return GameFile.read(file).customFaction().groups().stream().flatMap(group -> group.traits().stream())
                .filter(one -> one.trait().ref().name().equals(name)).findFirst().orElseThrow();
    }
}
