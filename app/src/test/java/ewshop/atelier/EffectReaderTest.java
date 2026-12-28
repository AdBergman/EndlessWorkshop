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
                "> Takes 3 extra Copper per Patience\nTakes 1 extra Copper per Wit (really Shield: 3 per Patience + 2 per Wit)",
                "> Ignores hats (really Hats help)");
    }

    /** Every empire has such a trait, and no window of the game shows it. */
    @Test
    void aTraitThatNoFactionNamesHasTheLinesOfItsEffects() {
        String moss = "DELETE FROM edges WHERE from_category = 'FactionDefinition' AND to_path = 'FactionTrait/Trait_Reed_Moss.json'";
        assertThat(linesOf("Trait_Reed_Moss")).as("its faction says what is hidden").isEmpty();

        TestGameFile.change(file, moss);

        assertThat(linesOf("Trait_Reed_Moss")).containsExactly("+3 Moss on Beds");
    }

    /** The effect gives 7 Laces per Knot. A word that the game does not have for a number is no mistake of the line. */
    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', nullValues = "none", value = {
            "Jars  | Knots | +7 Laces per Jars (really +7 Laces per Knots)",
            "Knots | Knots | +7 Laces per Knots",
            "Jars  | none  | +7 Laces per Jars"})
    void aLineThatCountsSomethingElseThanItsEffectIsWrong(String said, String known, String line) {
        if (known != null) {
            TestGameFile.change(file, "INSERT INTO texts (text_key, text) VALUES ('%Knots', ?)", known);
        }
        TestGameFile.change(file, "UPDATE records SET json = json_insert(json, '$.LocalizationLines[#]', json_object('Key', '%AddPropertyPerTarget', 'Parameters', "
                + "json_array(json_object('Parameter', '7'), json_object('Parameter', '%Laces'), json_object('Parameter', '%' || ?)))) "
                + "WHERE path = 'FactionTraitUIMappers/Trait_Lantern_Shoes.json'", said);
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_insert(value, '$[#]', json_object('kind', 'mapperLine', 'key', '%AddPropertyPerTarget', "
                + "'state', 'rendered', 'text', '+7 Laces per ' || ?)) WHERE path = 'FactionTraitUIMappers/Trait_Lantern_Shoes.json' AND field = 'tooltipLines'", said);
        TestGameFile.change(file, "UPDATE records SET json = json_insert(json, '$.Effects[0].PropertyEffects[#]', json_object('TargetProperty', 'LaceCount', "
                + "'ToTargetOperation', 0, 'RpnOperationStack', json_array(10, 9, 2), 'ConstantStack', json_array(json_object('RawValue', 7000)), "
                + "'PropertyLocalName', json_array('Knots'))) WHERE path = 'Descriptor/Effect_Laces.json'");

        assertThat(linesOf("Trait_Lantern_Shoes")).last().isEqualTo(line);
    }

    @Test
    void whatAnAbilityNeverDoesInABattleStandsApart() {
        GameData game = GameFile.read(file);

        assertThat(linesOf(game, "Ability_Glare")).hasSize(3).noneMatch(line -> line.contains("again"));
        assertThat(neverOf(game, "Ability_Glare")).containsExactly("Can stare again");
        assertThat(neverOf(game, "Ability_Swing")).isEmpty();
    }

    @Test
    void anAbilityThatNeverDoesAnythingInABattleHasOnlyLinesThatNeverHappen() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.groups[0].never', json('true')) WHERE key = 'Active_Glare' AND field = 'battleEffects'");

        GameData game = GameFile.read(file);

        assertThat(linesOf(game, "Ability_Glare")).isEmpty();
        assertThat(neverOf(game, "Ability_Glare")).hasSize(4).contains("When looked at:", "Can stare again");
    }

    /** Nothing in a battle has the amount, so it is of what the ability changes all the time. */
    @ParameterizedTest(name = "{0} {1}: {3}")
    @CsvSource(delimiter = '|', value = {
            "DamageReductionFlat        | 2 per Wit, as Defense        |                 | Defense: 2 per Wit",
            "ExperienceGainMultiplier   | 3% per Wit                   |                 | Experience: 3% per Wit",
            "FortificationBreachPerTurn | 0.1 per Wit, as Broken Walls |                 | Fortification damage: 0.1 per Wit",
            "DamageReductionFlat        | 10                           | DamageBonusFlat | Defense: 10",
            "DamageReductionFlat        | 10, as Defense               | DamageBonusFlat | 10, as Defense",
            "Luck                       | 10                           |                 | 10"})
    void anAmountIsOfWhatTheAbilityChanges(String property, String amount, String another, String said) {
        TestGameFile.change(file, "INSERT INTO tokens (token, print, word, forms) VALUES ('Defense', 'word', 'Varnish', '[]')");
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Ignores hats', 'Ignores [Defense]') WHERE key = 'Ability_Glare'");
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Hats help', ?) WHERE field = 'tooltipAmounts'", amount);
        TestGameFile.change(file, "INSERT INTO edges (from_path, json_pointer, to_path) VALUES "
                + "('UnitAbility/Ability_Glare.json', '/DescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Glare.json')");
        TestGameFile.change(file, "INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Glare.json', json_object('Effects', json_array("
                + "json_object('PropertyEffects', json_array(json_object('TargetProperty', ?), json_object('TargetProperty', ?))))))",
                property, another == null ? property : another);

        GameData game = GameFile.read(file);

        assertThat(linesOf(game, "Ability_Glare")).contains("> Ignores Varnish (really " + said + ")");
        assertThat(game.leftOut()).hasSize(said.contains(":") ? 0 : 1).allSatisfy(what -> assertThat(what).contains("of what", "Ability_Glare"));
    }

    /** The amount has one part, but two lines beside each other say "per". So one of them is about something else. */
    @Test
    void onlyTheWrongLineHasTheRightAmountIfTheOthersAreNotItsParts() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '3 per Patience + 2 per Wit', '2 per Wit') WHERE key LIKE '%Glare'");

        assertThat(linesOf("Ability_Glare")).contains("> Takes 3 extra Copper per Patience", "> Takes 1 extra Copper per Wit (really Shield: 2 per Wit)");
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

    /** The effect of the status is "-20% Flames" and "+30% Critical". What no line says goes with the wrong one. */
    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "Loses 40% [Flame] Flames            | Loses 40% Flames (really -20% Flames, +30% Critical)",
            "Loses 20 [Flame] Flames             | Loses 20 Flames (really -20% Flames, +30% Critical)",
            "Add 20% [Flame] Flames              | Add 20% Flames (really -20% Flames, +30% Critical)",
            "Maximizes [Flame] Flames to 20%     | Maximizes Flames to 20% (really -20% Flames, +30% Critical)",
            "Loses 20% [Flame] Flames            | Loses 20% Flames",
            "- 20% [Flame] Flames                | - 20% Flames",
            "Gains 5 Moss                        | Gains 5 Moss",
            "Flames take 40% longer              | Flames take 40% longer"})
    void aStatusSaysTheAmountOfItsEffectWhereItsTooltipHasAnother(String tooltip, String said) {
        writeTheTooltipOfDazzled(null, tooltip);

        assertThat(linesOf("Status_Dazzled")).containsExactly(said);
    }

    @Test
    void anEffectThatAnotherLineSaysDoesNotGoWithTheWrongOne() {
        writeTheTooltipOfDazzled(null, "Loses 40% Flames", "Gains 30% Critical");

        assertThat(linesOf("Status_Dazzled")).containsExactly("Loses 40% Flames (really -20% Flames)", "Gains 30% Critical");
    }

    /** What the player sees while setting up a game can differ from what happens in play. */
    @Test
    void aLineThatNobodySeesInPlayIsNotCorrected() {
        writeTheTooltipOfDazzled("gameSetup", "Loses 40% Flames");

        assertThat(linesOf("Status_Dazzled")).containsExactly("While dazzled:", "> -2 Range");
    }

    private void writeTheTooltipOfDazzled(String shownIn, String... lines) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.mapper', 'StatusUIMappers/Status_Dazzled.json') "
                + "WHERE field = 'displayText' AND key = 'Status_Dazzled'");
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) VALUES ('StatusUIMappers/Status_Dazzled.json', 'tooltipLines', '[]')");
        for (String line : lines) {
            TestGameFile.change(file, "UPDATE derived_fields SET value = json_insert(value, '$[#]', json_object('kind', 'mapperLine', 'key', '%1', "
                    + "'state', 'rendered', 'shownIn', ?, 'text', ?)) WHERE path = 'StatusUIMappers/Status_Dazzled.json'", shownIn, line);
        }
    }

    @Test
    void linesWithoutAHeadingStandAlone() {
        assertThat(linesOf("Ability_Wide_Swing")).containsExactly("Reaches everybody", "Wakes everybody");
    }

    private List<String> linesOf(String key) {
        return linesOf(GameFile.read(file), key);
    }

    private static List<String> linesOf(GameData game, String key) {
        return game.things().find(key).orElseThrow().effects().stream().map(EffectReaderTest::say).toList();
    }

    private static List<String> neverOf(GameData game, String key) {
        return game.things().find(key).orElseThrow().never().stream().map(EffectReaderTest::say).toList();
    }

    private static String say(EffectLine line) {
        return (line.under() ? "> " : "") + line.text().stream().flatMap(piece -> piece.text().stream()).collect(joining()).replace("  ", " ")
                + line.really().map(really -> " (really " + really.of().map(of -> of + ": ").orElse("") + really.amount() + ")").orElse("");
    }
}
