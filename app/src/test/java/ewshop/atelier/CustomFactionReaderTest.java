package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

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

    private void makeItOnlyForOwls(String key) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE field = 'factionGate' AND path LIKE '%/' || ? || '.json'",
                ONLY_FOR_OWLS, key);
    }

    private Choice trait(String name) {
        return GameFile.read(file).customFaction().groups().stream().flatMap(group -> group.traits().stream())
                .filter(one -> one.trait().ref().name().equals(name)).findFirst().orElseThrow();
    }
}
