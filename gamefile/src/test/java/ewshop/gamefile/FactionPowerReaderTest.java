package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.FactionPowers;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** What only some factions can do is a power, whatever the export calls it. */
class FactionPowerReaderTest {
    private static final String EVERYBODY = "{\"Faction_Lantern\": true, \"Faction_Reed\": true, \"Faction_Owl\": true}";
    private static final String TECHNOLOGY = "TechnologyDefinition/Tech_Rope.json";

    private final Path file = TestGameFile.create();

    /** Everybody can research the Rope, which opens "Dim the Lamps". */
    @BeforeEach
    void theRopeIsForEverybody() {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE path = ? AND field = 'factionGate'", TECHNOLOGY);
        gate(TECHNOLOGY, EVERYBODY);
    }

    @Test
    void whatEverybodyCanResearchIsAnAction() {
        assertThat(kindOf("Action_Dim")).isEqualTo(Kind.ACTION);
    }

    @Test
    void whatOneFactionCanResearchIsItsPower() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE path = ? AND field = 'factionGate'",
                "{\"factions\": {\"Faction_Lantern\": false, \"Faction_Reed\": true, \"Faction_Owl\": null}}", TECHNOLOGY);

        assertThat(kindOf("Action_Dim")).isEqualTo(Kind.FACTION_ACTION);
        assertThat(GameFile.read(file).majorFactions()).filteredOn(faction -> !faction.otherPowers().isEmpty()).singleElement().satisfies(reeds -> {
            assertThat(reeds.ref().name()).isEqualTo("Reed Folk");
            assertThat(reeds.otherPowers()).singleElement().satisfies(power -> {
                assertThat(power.ref().key()).isEqualTo("Action_Dim");
                assertThat(power.from()).extracting(Ref::key).containsExactly("Tech_Rope");
            });
        });
    }

    /** One version of a technology for one faction and one for the others: together that is everybody. */
    @Test
    void whatEachFactionResearchesInItsOwnWayIsAnAction() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE path = ? AND field = 'factionGate'",
                "{\"factions\": {\"Faction_Lantern\": false, \"Faction_Reed\": true, \"Faction_Owl\": true}}", TECHNOLOGY);
        assertThat(kindOf("Action_Dim")).isEqualTo(Kind.FACTION_ACTION);

        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) SELECT 'TechnologyDefinition/Tech_Rope_Lantern.json', field, value "
                + "FROM derived_fields WHERE path = ? AND field = 'gives'", TECHNOLOGY);
        gate("TechnologyDefinition/Tech_Rope_Lantern.json", "{\"Faction_Lantern\": true}");

        assertThat(kindOf("Action_Dim")).isEqualTo(Kind.ACTION);
    }

    /** Nothing opens it. The record is named by the Reed Folk, and is not a second row beside the action that it belongs to. */
    @Test
    void aRecordNamedByAFactionSaysWhoseItIs() {
        add("FactionActionUIMappers/FactionActionTypeReed_Hum.json", "Hum along");
        add("ArmyActionTypeUIMappers/ArmyActionTypeHum.json", "Hum");
        same("ArmyActionTypeUIMappers/ArmyActionTypeHum.json", "FactionActionUIMappers/FactionActionTypeReed_Hum.json");
        same("FactionActionUIMappers/FactionActionTypeReed_Hum.json", "ArmyActionTypeUIMappers/ArmyActionTypeHum.json");
        GameData game = GameFile.read(file);

        Ref hum = game.things().find("ArmyActionTypeHum").orElseThrow().ref();
        assertThat(hum.kind()).isEqualTo(Kind.FACTION_ACTION);
        assertThat(FactionPowers.of(game).get(hum)).extracting(Ref::name).isEqualTo(List.of("Reed Folk"));
        assertThat(game.things().find("ArmyActionTypeHum").orElseThrow().faction()).map(Ref::name).contains("Reed Folk");
        assertThat(game.things().find("FactionActionTypeReed_Hum")).hasValueSatisfying(other -> assertThat(other.listed()).isFalse());
    }

    /** The export has the ranks of a gauge among the actions. */
    @Test
    void aTitleThatNothingGivesAndNothingIsSaidAboutIsNotListed() {
        add("EmpireActionDefinition/Act_Rank.json", "Lamp Sergeant");
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES (?, 'factionAction', ?)", "EmpireActionDefinition/Act_Rank.json",
                "{\"money\": null, \"influence\": null, \"cooldown\": null, \"resources\": [], \"amounts\": [], \"factionStates\": []}");

        assertThat(GameFile.read(file).things().find("Act_Rank")).hasValueSatisfying(rank -> assertThat(rank.listed()).isFalse());
    }

    private Kind kindOf(String key) {
        return GameFile.read(file).things().find(key).orElseThrow().ref().kind();
    }

    private void gate(String path, String factions) {
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES (?, 'factionGate', ?)", path, "{\"factions\": " + factions + "}");
    }

    private void add(String path, String title) {
        TestGameFile.change(file, "INSERT INTO texts (text_key, text) VALUES (?, ?)", "%" + path, title);
        String kind = path.startsWith("Empire") ? "factionAction" : "action";
        for (String[] field : new String[][] {{"displayText", "{\"title\": \"%" + path + "\", \"description\": null}"},
                {"recordKind", "{\"kind\": \"" + kind + "\"}"}, {"visibility", "{\"visibility\": \"public\"}"}}) {
            TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES (?, ?, ?)", path, field[0], field[1]);
        }
    }

    private void same(String path, String other) {
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES (?, 'sameAction', ?)", path,
                "[{\"path\": \"" + other + "\", \"key\": \"x\", \"basis\": \"gameCode\"}]");
    }
}
