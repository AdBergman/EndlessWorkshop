package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** In the invented file a Torchbearer that has moved 4 tiles gets Long Stride and takes the Retaliation from its target. */
class ChargesTest {
    private static final String WHAT_IT_DOES = "Long Stride removes the Retaliation of the target";

    private final Path file = TestGameFile.create();

    @Test
    void theTextOfAClassSaysWhatItsChargeDoes() {
        Thing torch = thing("Class_Torch");

        assertThat(torch.effects()).extracting(EffectLine::words)
                .containsSubsequence("When attacking after moving at least 4 Tiles:", WHAT_IT_DOES)
                .doesNotContain("Adds 40% Critical Chance");
        assertThat(torch.never()).singleElement().satisfies(line -> {
            assertThat(line.words()).isEqualTo("Adds 40% Critical Chance");
            assertThat(line.noSuchEffect()).isTrue();
        });
    }

    /** Nothing is promised there, and the name alone explains nothing. */
    @Test
    void theSameStandsWhereTheTextOnlyNamesTheStatus() {
        Thing torch = thing("Class_Torch_Hero");

        assertThat(torch.effects()).extracting(EffectLine::words).containsExactly("When attacking after moving at least 4 Tiles:", WHAT_IT_DOES);
        assertThat(torch.effects().getLast().text()).flatExtracting(piece -> piece.link().stream().toList()).extracting(Ref::key)
                .contains("Status_Long_Stride");
        assertThat(torch.never()).isEmpty();
    }

    /** The next export can have another rule, or another text. Then the game's own words stand there, and somebody has to look. */
    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "the rule asks for more tiles     | UPDATE derived_fields SET value = replace(value, '\"value\": 4', '\"value\": 5')",
            "the text promises something else | UPDATE derived_fields SET value = replace(value, '%UnitAbility_Focus_NoCondition', '%Else')",
            "the status does it now           | INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES"
                    + " ('UnitStatusDefinition_Battle/Status_Long_Stride.json', '/Descriptor/serializableElementName',"
                    + " 'Descriptor/Stride.json', 'Stride'),"
                    + " ('Descriptor/Stride.json', '/Effects/0/PropertyEffects/0/TargetProperty', NULL, 'Focus')"})
    void whatHasChangedIsReported(String what, String change) {
        TestGameFile.change(file, change);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(reported -> assertThat(reported).contains("charge", "Class_Torch"));
        assertThat(game.things().find("Class_Torch").orElseThrow().effects()).extracting(EffectLine::words).contains("Adds 40% Critical Chance");
    }

    private Thing thing(String key) {
        return GameFile.read(file).things().find(key).orElseThrow();
    }
}
