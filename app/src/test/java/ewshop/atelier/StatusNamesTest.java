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

    private List<EffectLine> linesOf(String ability, String line) {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'tooltipLines'"
                + " AND path = (SELECT value ->> '$.mapper' FROM derived_fields"
                + " WHERE field = 'displayText' AND path = ?)", "UnitAbility/" + ability + ".json");
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES (?, 'tooltipLines', json_array(json_object("
                + "'kind', 'mapperLine', 'key', 'said', 'state', 'rendered', 'text', ?)))", "UnitAbility/" + ability + ".json", line);
        return GameFile.read(file).things().find(ability).orElseThrow().effects();
    }
}
