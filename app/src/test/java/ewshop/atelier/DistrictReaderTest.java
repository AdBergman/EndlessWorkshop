package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.District;
import ewshop.core.GameData;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/** What happens when the file has less than the reader expects. What the answer says of a good file stands in CitiesControllerTest. */
class DistrictReaderTest {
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

    private GameData readAfter(String change) {
        JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + file)).sql(change).update();
        return GameFile.read(file);
    }
}
