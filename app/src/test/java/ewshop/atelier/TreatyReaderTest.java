package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.GameData;
import ewshop.core.Treaty;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class TreatyReaderTest {
    private final Path file = TestGameFile.create();

    /** Without its words a rule would look like no rule at all. */
    @ParameterizedTest(name = "{1} of {0}")
    @CsvSource({
            "treatyPrice, words, Treaty_Polite_Nod",
            "treatyPrice, use, Treaty_Polite_Nod",
            "treatyPrice, canCancel, Treaty_Cold_Porridge",
            "treatyPrice, cancel, Treaty_Lamp_Loan",
            "treatyPrice, base, Treaty_Polite_Nod",
            "treatyPrice, perOpinion, Treaty_Polite_Nod",
            "treatyPrice, lowest, Treaty_Polite_Nod",
            "treatyPrice, highest, Treaty_Polite_Nod",
            "treatyPrice, changes, Treaty_Polite_Nod",
            "treatyPrice, plain, Treaty_Lamp_Loan",
            "treatyTerms, endsWords, Treaty_Cold_Porridge",
            "forbiddenRelations, relations, Treaty_Polite_Nod"})
    void aRenamedPartIsReported(String field, String part, String leftOut) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = ?",
                "\"" + part + "\"", "\"" + part + "Renamed\"", field);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(leftOut));
        assertThat(game.treaties()).noneMatch(treaty -> treaty.ref().key().equals(leftOut));
    }

    /** A treaty can lack it, so only a file in which none has one says that something is wrong. */
    @Test
    void aHighestPriceThatNoTreatyHasIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '\"most\"', '\"mostRenamed\"') WHERE field = 'treatyPrice'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("highest price of a treaty"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"IsBilateral", "IsTemporary", "Duration"})
    void aTreatyThatDoesNotSayHowLongItLastsIsLeftOut(String fact) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, 'Renamed')", fact);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Treaty_Lamp_Loan"));
        assertThat(game.treaties()).noneMatch(treaty -> treaty.ref().name().equals("Lamp Loan"));
    }

    /** The one treaty whose lines say the opposite of its text. Neither its page nor a tooltip shows them. */
    @Test
    void theLinesOfCoralSiphonAreNotKnown() {
        for (String table : List.of("derived_fields", "derived_links", "records")) {
            TestGameFile.change(file, "UPDATE " + table + " SET path = ? WHERE path = 'TreatyDefinition/Treaty_Lamp_Loan.json'",
                    EffectReader.TURNED_ROUND);
        }

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).isEmpty();
        Treaty siphon = game.treaties().stream().filter(treaty -> treaty.ref().name().equals("Lamp Loan")).findFirst().orElseThrow();
        assertThat(siphon.effects()).isNull();
        assertThat(game.things().find(siphon.ref().key()).orElseThrow().effects()).isEmpty();
    }

    @Test
    void aDamagedTreatyTakesOnlyItselfAway() {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'treatyPrice' AND path LIKE '%Treaty_Polite_Nod.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Treaty_Polite_Nod");
        assertThat(game.treaties()).extracting(treaty -> treaty.ref().name()).containsExactly("Cold Porridge", "Lamp Loan");
    }
}
