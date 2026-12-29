package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Item;
import ewshop.domain.Source;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What happens with the ways to get a thing that cannot be read. */
class SourceReaderTest {
    private static final String ROD = "EquipmentDefinition/Equipment_Rod.json";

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
                ROD, "$.from[2].key");

        assertThat(GameFile.read(file).equipment().items()).filteredOn(item -> item.ref().key().equals("Equipment_Rod"))
                .flatExtracting(Item::sources).extracting(Source::oneOf).contains(Optional.of(2));
    }

    /** The way itself only names the event. */
    @Test
    void anEventKnowsWhichOfItsAnswersGivesTheThing() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.from[2].kind', 'event') "
                + "WHERE path = ? AND field = 'sources'", ROD);
        TestGameFile.change(file, "UPDATE derived_links SET to_path = 'NarrativeEvent/Event_Storm.json' "
                + "WHERE path = ? AND place = '$.from[2].key'", ROD);
        assertThat(answersFor("Equipment_Rod")).containsExactly("Hide");

        letThemDanceForTheRod();
        // Nobody can choose what is left, so every answer gives it.
        assertThat(answersFor("Equipment_Rod")).isEmpty();
    }

    private void letThemDanceForTheRod() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, "
                + "'$.answers[2].effects', json_extract(value, '$.answers[0].effects')) WHERE path = 'NarrativeEvent/Event_Storm.json'");
    }

    private List<String> answersFor(String item) {
        return GameFile.read(file).equipment().items().stream().filter(one -> one.ref().key().equals(item))
                .flatMap(one -> one.sources().stream()).flatMap(source -> source.answer().stream()).toList();
    }
}
