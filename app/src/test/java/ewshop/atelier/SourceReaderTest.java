package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Item;
import ewshop.core.Source;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What happens with the ways to get a thing that cannot be read. */
class SourceReaderTest {
    private final Path file = TestGameFile.create();

    /** Most ways lack these, so no single record can tell. */
    @ParameterizedTest(name = "{0}")
    @CsvSource({
            "factions, only for some factions",
            "drawn, only some versions of a quest",
            "oneOf, one of several things",
            "when, army that a faction begins with"})
    void aRenamedPartOfAllWaysIsReported(String part, String reported) {
        String sql = "UPDATE derived_fields SET value = replace(value, '\"' || ? || '\"', '\"renamed\"') WHERE field = 'sources'";
        TestGameFile.change(file, sql, part);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    /** The way itself only says that it is one of several. */
    @Test
    void aQuestKnowsOfHowManyThingsItGivesOne() {
        TestGameFile.change(file, "UPDATE derived_links SET to_path = 'QuestDefinition/Story_Reed_2_Loud.json' WHERE path = ? AND place = ?",
                "EquipmentDefinition/Equipment_Rod.json", "$.from[2].key");

        assertThat(GameFile.read(file).equipment().items()).filteredOn(item -> item.ref().key().equals("Equipment_Rod"))
                .flatExtracting(Item::sources).extracting(Source::oneOf).contains(Optional.of(2));
    }
}
