package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.domain.VeterancyLevel;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What a unit gains with each level, and what happens when one rule for all units would not be true. */
class VeterancyReaderTest {
    private final Path file = TestGameFile.create();

    @Test
    void aLevelSaysWhatItAddsToTheOneBefore() {
        assertThat(GameFile.read(file).units().veterancy()).containsExactly(new VeterancyLevel(1, 40, 10, 20, 3), new VeterancyLevel(2, 90, 15, 20, 4));
    }

    @ParameterizedTest(name = "{2}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "`\"Validations\":[]`           | `\"Validations\":[\"Tag_Wings\"]`       | only for some units",
            "`\"PropertyToFollow\":[]`      | `\"PropertyToFollow\":[\"Army\"]`       | for the whole army",
            "`\"RpnOperationStack\":[]`     | `\"RpnOperationStack\":[10,9,2]`        | depends on something",
            "`\"DamageReductionFlat\"`      | `\"Luck\"`                              | adds something else",
            "`\"HealthPoints\",\"ToTargetOperation\":4` | `\"HealthPoints\",\"ToTargetOperation\":0` | adds points and not a share",
            "`:150}`                        | `:155}`                                 | half a percent"})
    void withOneLevelThatTheSiteCannotSayNoneIsKnown(String old, String changed, String why) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, ?) WHERE path = 'LevelDescriptor/Effect_Wide_Awake.json'", old, changed);

        noLevelIsKnown();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "DELETE FROM derived_fields WHERE key = 'Level_Awake'",
            "DELETE FROM derived_links WHERE path LIKE 'VeterancyLevel/%'",
            "DELETE FROM records WHERE path = 'LevelDescriptor/Effect_Awake.json'",
            "UPDATE derived_fields SET value = replace(value, '\"level\"', '\"step\"') WHERE field = 'veterancyLevel'"})
    void withALevelMissingNoneIsKnown(String change) {
        TestGameFile.change(file, change);

        noLevelIsKnown();
    }

    private void noLevelIsKnown() {
        GameData game = GameFile.read(file);

        assertThat(game.units().veterancy()).isNull();
        assertThat(game.units().units()).isNotEmpty();
        assertThat(game.leftOut()).singleElement().asString().contains("levels of units");
    }

    @Test
    void whatALevelGivesIsKnownEvenIfNobodyKnowsTheExperience() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '\"xp\"', '\"points\"') WHERE field = 'veterancyLevel'");

        GameData game = GameFile.read(file);

        assertThat(game.units().veterancy()).extracting(VeterancyLevel::experience).containsExactly(null, null);
        assertThat(game.leftOut()).singleElement().asString().contains("experience for a level");
    }
}
