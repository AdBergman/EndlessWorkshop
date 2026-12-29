package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;

/** In the invented file the record of Sudden Flash brings Dazzled, and that of Wide Hat brings Shaded. */
class StatusNamesTest {
    private final Path file = TestGameFile.create();

    @Test
    void aStatusThatTheRecordBringsIsLinkedWhereALineNamesIt() {
        assertThat(linesOf("Ability_Flash", "Applies Dazzled to its target")).singleElement().satisfies(line -> {
            assertThat(line.words()).isEqualTo("Applies Dazzled to its target");
            assertThat(line.text()).flatExtracting(piece -> piece.link().map(Ref::key).stream().toList()).containsExactly("Status_Dazzled");
            assertThat(line.text().get(1).text()).contains("Dazzled");
        });
    }

    @Test
    void everyOtherNameStaysAWord() {
        assertThat(linesOf("Ability_Flash", "Shaded Units are never Dazzledish")).flatExtracting(EffectLine::text).extracting(Piece::link)
                .allMatch(link -> link.isEmpty());
        assertThat(linesOf("Ability_Swing", "Applies Dazzled")).flatExtracting(EffectLine::text).noneMatch(piece -> piece.link().isPresent());
    }

    @Test
    void ofTwoWithOneNameNobodyKnowsWhichOneIsMeant() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Dazzled, badly', 'Dazzled') WHERE field = 'displayText'");
        TestGameFile.change(file, "UPDATE texts SET text = 'Dazzled' WHERE text = 'Dazzled, badly'");

        assertThat(linesOf("Ability_Flash", "Applies Dazzled")).flatExtracting(EffectLine::text).noneMatch(piece -> piece.link().isPresent());
    }

    /** No ability of a class says it: the game puts the name of the status into the line itself. */
    @Test
    void aStatusIsLinkedThatTheLinesOfAClassName() {
        String line = "Applies Dazzled to adjacent friendly Units";
        assertThat(linksOfTheClass(line)).isEmpty();

        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.mapper', 'UIMapper/' || key || '.json')"
                + " WHERE field = 'displayText' AND key IN ('Class_Torch', 'Status_Dazzled')");
        TestGameFile.change(file, "INSERT INTO edges (from_path, json_pointer, to_path) VALUES ('UIMapper/Class_Torch.json',"
                + " '/LocalizationLines/0/Parameters/0/UIMapperReference/serializableElementName', 'UIMapper/Status_Dazzled.json')");
        assertThat(linksOfTheClass(line)).containsExactly("Status_Dazzled");
    }

    private List<String> linksOfTheClass(String line) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$[0].text', ?)"
                + " WHERE field = 'tooltipLines' AND key = 'Class_Torch'", line);
        return GameFile.read(file).things().find("Class_Torch").orElseThrow().effects().stream().flatMap(one -> one.text().stream())
                .flatMap(piece -> piece.link().stream()).map(Ref::key).toList();
    }

    private List<EffectLine> linesOf(String ability, String line) {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'tooltipLines'"
                + " AND path = (SELECT value ->> '$.mapper' FROM derived_fields"
                + " WHERE field = 'displayText' AND path = ?)", "UnitAbility/" + ability + ".json");
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES (?, 'tooltipLines', json_array(json_object("
                + "'kind', 'mapperLine', 'key', 'said', 'state', 'rendered', 'text', ?)))", "UnitAbility/" + ability + ".json", line);
        return GameFile.read(file).things().find(ability).orElseThrow().effects();
    }
}
