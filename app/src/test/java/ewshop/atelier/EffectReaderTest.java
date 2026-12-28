package ewshop.atelier;

import static java.util.stream.Collectors.joining;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.GameData;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class EffectReaderTest {
    private final Path file = TestGameFile.create();

    @Test
    void aLineWithAHoleSaysTheAmountAndTheLinesWithItsPartsGo() {
        assertThat(linesOf("Ability_Swing")).containsExactly(
                "When swinging:", "> Gives Flames to everybody near: 2 per Patience + 1 per Wit", "> Works once per Night");
    }

    @Test
    void aWrongAmountHasTheRightOneBesideItOnceForAllItsLines() {
        assertThat(linesOf("Ability_Glare")).containsExactly(
                "When looked at:",
                "> Takes 3 extra Copper per Patience\nTakes 1 extra Copper per Wit (really 3 per Patience + 2 per Wit)",
                "> Ignores hats (really Hats help)");
    }

    /** The amount has one part, but two lines beside each other say "per". So one of them is about something else. */
    @Test
    void onlyTheWrongLineHasTheRightAmountIfTheOthersAreNotItsParts() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '3 per Patience + 2 per Wit', '2 per Wit') WHERE field = 'tooltipAmounts'");

        assertThat(linesOf("Ability_Glare")).contains("> Takes 3 extra Copper per Patience", "> Takes 1 extra Copper per Wit (really 2 per Wit)");
    }

    /** In the first the words promise the hero something that only the others get. In the second nobody knows the amount. */
    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', value = {
            "\"words\": \"Gives Flames to       | \"words\": \"Gives Flames to this Unit and",
            "\"words\": \"Gives Flames to everybody near: 2 per Patience + 1 per Wit\" | \"words\": null"})
    void aHoleWithWordsThatAreWrongOrMissingLeavesOnlyItsLineOut(String old, String changed) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = 'tooltipAmounts'", old, changed);

        assertThat(linesOf("Ability_Swing")).containsExactly(
                "When swinging:", "> Gains 2 extra Flames per Patience", "> Gains 1 extra Flames per Wit", "> Works once per Night");
    }

    @Test
    void theUnitItselfIsNamedWhereItGetsSomethingToo() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(replace(value, 'Flames to', 'Flames to this Unit and'), "
                + "'\"to\": \"', '\"to\": \"the unit itself and ') WHERE field = 'tooltipAmounts'");

        assertThat(linesOf("Ability_Swing")).contains("> Gives Flames to this Unit and everybody near: 2 per Patience + 1 per Wit");
    }

    @Test
    void whenNoHoleIsFilledAnyMoreThatIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '\"holes\"', '\"gaps\"') WHERE field = 'tooltipAmounts'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("words for a hole");
    }

    @Test
    void anAmountForALineThatIsNotThereIsReportedAndDoesNotStopTheStart() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '\"line\": 1', '\"line\": 9') WHERE key = 'Ability_Swing'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Ability_Swing", "tooltipAmounts");
        assertThat(game.things().find("Ability_Swing")).isEmpty();
    }

    @Test
    void linesWithoutAHeadingStandAlone() {
        assertThat(linesOf("Ability_Wide_Swing")).containsExactly("Reaches everybody", "Wakes everybody");
    }

    private List<String> linesOf(String key) {
        return GameFile.read(file).things().find(key).orElseThrow().effects().stream().map(EffectReaderTest::say).toList();
    }

    private static String say(EffectLine line) {
        return (line.under() ? "> " : "") + line.text().stream().flatMap(piece -> piece.text().stream()).collect(joining()).replace("  ", " ")
                + line.really().map(amount -> " (really " + amount + ")").orElse("");
    }
}
