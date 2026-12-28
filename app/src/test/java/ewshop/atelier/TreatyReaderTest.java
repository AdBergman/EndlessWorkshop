package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.GameData;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class TreatyReaderTest {
    private final Path file = TestGameFile.create();

    /** Without its words a rule would look like no rule at all. */
    @ParameterizedTest(name = "{1} of {0}")
    @CsvSource({
            "treatyPrice, words, Treaty_Polite_Nod",
            "treatyTerms, words, Treaty_Lamp_Loan",
            "treatyTerms, conditions, Treaty_Polite_Nod",
            "treatyTerms, endsWords, Treaty_Cold_Porridge",
            "treatyTerms, ends, Treaty_Polite_Nod",
            "forbiddenRelations, words, Treaty_Cold_Porridge",
            "forbiddenRelations, relations, Treaty_Polite_Nod"})
    void aRenamedPartIsReported(String field, String part, String leftOut) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = ?",
                "\"" + part + "\"", "\"" + part + "Renamed\"", field);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(leftOut));
        assertThat(game.treaties()).noneMatch(treaty -> treaty.ref().key().equals(leftOut));
    }

    @Test
    void aDamagedTreatyTakesOnlyItselfAway() {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'treatyPrice' AND path LIKE '%Treaty_Lamp_Loan.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Treaty_Lamp_Loan");
        assertThat(game.treaties()).extracting(treaty -> treaty.ref().name()).containsExactly("Cold Porridge", "Polite Nod");
    }
}
