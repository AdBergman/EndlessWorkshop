package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.District;
import ewshop.domain.District.Beside;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What happens when the file has less than the reader expects. What the answer says of a good file stands in CitiesControllerTest. */
class DistrictReaderTest {
    private static final Ref LAMP_POST = new Ref(Kind.DISTRICT, "District_Post", "Lamp Post");

    private final Path file = TestGameFile.create();

    @ParameterizedTest(name = "{1}")
    @CsvSource(quoteCharacter = '`', value = {
            "UPDATE derived_fields SET field = 'levelsUp' WHERE field = 'levelUp', the field levelUp",
            "`UPDATE derived_fields SET value = replace(value, 'factions', 'who') WHERE field = 'levelUp'`, No District has a second level",
            "UPDATE edges SET json_pointer = '/Neighbours/0' WHERE json_pointer LIKE '/OwnSynergyReferences/%', No District gets anything"
    })
    void whatNoDistrictHasAnyMoreIsReported(String renamed, String report) {
        assertThat(readAfter(renamed).leftOut()).anyMatch(problem -> problem.contains(report));
    }

    /** Without anybody, "only for" would be empty, and the page would read that as everybody. */
    @Test
    void aDistrictForNobodyIsLeftOutAndNotShownToEverybody() {
        GameData game = readAfter("UPDATE derived_fields SET value = '{\"factions\": {\"Faction_Lantern\": false}}'"
                + " WHERE key = 'District_Post' AND field = 'factionGate'");

        assertThat(game.leftOut()).anyMatch(problem -> problem.contains("District_Post.json") && problem.contains("does not say who can have it"));
        assertThat(game.cities().districts()).extracting(District::building).extracting(building -> building.ref().name()).doesNotContain("Lamp Post");
    }

    /** Between one neighbour and all of them the site has no words, and it must not call it one of the two. */
    @Test
    void aLimitOnNeighboursThatTheSiteDoesNotKnowIsReported() {
        assertThat(readAfter("UPDATE derived_fields SET value = '{\"tiles\": 3}' WHERE key = 'Synergy_Bog' AND field = 'maxStack'").leftOut())
                .first().asString().contains("District_Post.json", "at most 3 neighbours");
    }

    /** The line names the lowest of the levels that count. A level is a tag that a District inherits. */
    @Test
    void aNeighbourThatCountsFromTheSecondLevelOnNamesTheDistrictsThatGetThere() {
        theTorchGainsFrom("Lit District - Level 2", "Tag_Tall", "Tag_Taller");
        assertThat(besideTheTorch()).isEqualTo(new Beside("Lit District - Level 2 or 3", List.of(LAMP_POST), Optional.of(2)));
    }

    @Test
    void aTagThatTheFirstLevelHasTooSaysNothingAboutTheLevel() {
        theTorchGainsFrom("Lit District", "Tag_Lit");
        assertThat(besideTheTorch()).isEqualTo(new Beside("Lit District", List.of(), Optional.empty()));
    }

    private void theTorchGainsFrom(String words, String... tags) {
        change("UPDATE derived_fields SET value = replace(value, 'Pond or Deep Pond', ?) WHERE key = 'Synergy_Water' AND field = 'tooltipLines'",
                words);
        change("UPDATE derived_fields SET value = json_object('neighbour', json_object('kind', 'District', 'names', json(?)))"
                + " WHERE key = 'Synergy_Water' AND field = 'synergyConditions'", Arrays.stream(tags).map(tag -> '"' + tag + '"').toList().toString());
        for (int place = 0; place < tags.length; place++) {
            change("INSERT INTO derived_links (path, field, place, to_path) VALUES ('SynergyDefinition/Synergy_Water.json', 'synergyConditions', ?, ?)",
                    "$.neighbour.names[" + place + "]", "DistrictTagDescriptors/" + tags[place] + ".json");
        }
    }

    private Beside besideTheTorch() {
        return GameFile.read(file).cities().districts().stream().filter(district -> district.building().ref().key().equals("District_Torch"))
                .findFirst().orElseThrow().adjacency().getFirst().beside().getFirst();
    }

    private void change(String sql, Object... values) {
        TestGameFile.change(file, sql, values);
    }

    private GameData readAfter(String change) {
        change(change);
        return GameFile.read(file);
    }
}
