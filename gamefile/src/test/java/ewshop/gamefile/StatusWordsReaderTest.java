package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** A wrong word in brackets is worse than none: the name has its pop-up. */
class StatusWordsReaderTest {
    private static final String EFFECT = "UnitStatusDescriptor_Battle/Effect_Dazzled%s.json";

    private final Path file = TestGameFile.create();

    @Test
    void aStatusThatDoesMoreThanTwoThingsHasNoWords() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'hidden', 'rendered') WHERE path = ?", EFFECT.formatted(""));

        assertThat(GameFile.read(file).statusWords()).doesNotContainKey("Status_Dazzled");
    }

    /** Such as "+1 Defense for each other Defense", which stands beside the +10 Defense of whoever defends. */
    @Test
    void aRuleBesideAPlainAmountIsNotWrittenOut() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '\"rendered\", \"text\": \"+30%', '\"rule\", \"text\": \"+30%')"
                + " WHERE path = ?",
                EFFECT.formatted(""));

        assertThat(GameFile.read(file).statusWords()).containsEntry("Status_Dazzled", "-20% Flames");
    }

    @ParameterizedTest(name = "{0} {1}: {2}")
    @CsvSource({"DamageReductionFlat, 7, Defense 0", "DamageMax, 2, ", "LandSpeed, 6, "})
    void whatLeavesNothingHasWordsOnlyIfTheSiteKnowsThem(String property, int operation, String words) {
        TestGameFile.change(file, "UPDATE records SET json = json_replace(json, '$.Effects[0].PropertyEffects[0].TargetProperty', ?,"
                + "'$.Effects[0].PropertyEffects[0].ToTargetOperation', ?) WHERE path = ?", property, operation, EFFECT.formatted("_2"));

        assertThat(GameFile.read(file).statusWords().get("Status_Dazzled_2")).isEqualTo(words);
    }

    @Test
    void whoeverIsCertainlyHitWhereItHurtsIsTold() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Status_Dusted', 'Status_Dazzled')"
                + " WHERE field = 'battleEffects'");

        assertThat(GameFile.read(file).statusWords()).containsEntry("Status_Dazzled", "the next hit is a Critical Strike");
    }

    @Test
    void aRuleThatIsGoneIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'RoundEnd', 'Dawn') WHERE field = 'battleEffects'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("a status that hurts in each round");
        assertThat(game.statusWords()).doesNotContainKey("Status_Shaded");
    }
}
