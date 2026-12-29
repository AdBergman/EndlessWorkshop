package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.Thing;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** In the invented file Sudden Flash adds Dazzled, Hand Mirror takes it away, and Wide Hat adds Shaded. */
class MissingStatusesTest {
    private final Path file = TestGameFile.create();

    @Test
    void whatNoEffectAddsIsOnlyPromised() {
        Thing flash = with("Ability_Flash", "When blinking:", "[DoubleArrow]\u00a0Applies Shaded to targeted Units", "[DoubleArrow] Applies Dazzled");

        assertThat(flash.effects()).extracting(EffectLine::words).containsExactly("When blinking:", "Applies Dazzled");
        assertThat(flash.never()).singleElement().satisfies(line -> {
            assertThat(line.words()).isEqualTo("Applies Shaded to targeted Units");
            assertThat(line.noSuchEffect()).isTrue();
        });
    }

    /** Without its line the heading says nothing, and the line says little without the heading. */
    @Test
    void theHeadingGoesWithItsOnlyLine() {
        Thing mirror = with("Ability_Mirror", "When blinking:", "[DoubleArrow] Applies Dazzled");

        assertThat(mirror.effects()).isEmpty();
        assertThat(mirror.never()).extracting(EffectLine::words).containsExactly("When blinking:", "Applies Dazzled");
        assertThat(mirror.never()).allMatch(EffectLine::noSuchEffect);
    }

    @ParameterizedTest
    @ValueSource(strings = {"Applies Glue to targeted Units", "Removes Dazzled", "Against Units with Shaded: +2 Hold"})
    void everyOtherLineStaysAnEffect(String line) {
        Thing mirror = with("Ability_Mirror", line);

        assertThat(mirror.effects()).extracting(EffectLine::words).containsExactly(line);
        assertThat(mirror.never()).isEmpty();
    }

    /** "Cavalry" describes the whole class, and another ability of the class does it. */
    @Test
    void oneAbilityOfAClassSpeaksForAllOfThem() {
        TestGameFile.change(file, "INSERT INTO edges (from_path, json_pointer, to_path) VALUES "
                + "('UnitClass_BaseClass/Class_Torch.json', '/OwnAbilityReferences/0/serializableElementName', 'UnitAbility/Ability_Mirror.json'), "
                + "('UnitClass_BaseClass/Class_Torch.json', '/OwnAbilityReferences/1/serializableElementName', 'UnitAbility/Ability_Flash.json')");

        assertThat(with("Ability_Mirror", "Applies Dazzled").never()).isEmpty();
    }

    @Test
    void whatNobodyHasStaysAsItIs() {
        TestGameFile.change(file, "DELETE FROM edges WHERE to_path = 'UnitAbility/Ability_Mirror.json'");

        assertThat(with("Ability_Mirror", "Applies Dazzled").never()).isEmpty();
    }

    private Thing with(String ability, String... tooltip) {
        String path = "UnitAbility/" + ability + ".json";
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.mapper', 'UIMapper/Tooltip.json') WHERE field = 'displayText' AND path = ?", path);
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES ('UIMapper/Tooltip.json', 'tooltipLines', '[]')");
        for (String line : List.of(tooltip)) {
            TestGameFile.change(file, "UPDATE derived_fields SET value = json_insert(value, '$[#]', json_object("
                    + "'kind', 'mapperLine', 'key', 'said', 'state', 'rendered', 'text', ?)) WHERE path = 'UIMapper/Tooltip.json'", line);
        }
        return GameFile.read(file).things().find(ability).orElseThrow();
    }
}
