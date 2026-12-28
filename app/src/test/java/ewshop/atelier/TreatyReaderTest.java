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
            "treatyPrice, use, Treaty_Polite_Nod",
            "treatyPrice, canCancel, Treaty_Cold_Porridge",
            "treatyPrice, cancel, Treaty_Lamp_Loan",
            "treatyPrice, base, Treaty_Polite_Nod",
            "treatyPrice, perOpinion, Treaty_Polite_Nod",
            "treatyPrice, lowest, Treaty_Polite_Nod",
            "treatyPrice, highest, Treaty_Polite_Nod",
            "treatyPrice, changes, Treaty_Polite_Nod",
            "treatyPrice, plain, Treaty_Lamp_Loan",
            "treatyTerms, plain, Treaty_Lamp_Loan",
            "treatyTerms, side, Treaty_Lamp_Loan",
            "treatyTerms, absent, Treaty_Lamp_Loan",
            "treatyTerms, orElse, Treaty_Polite_Nod",
            "treatyTerms, eitherWay, Treaty_Polite_Nod",
            "treatyTerms, ends, Treaty_Cold_Porridge",
            "treatyTerms, type, Treaty_Loud_Bell",
            "treatyPrice, type, Treaty_Loud_Bell",
            "forbiddenRelations, relations, Treaty_Polite_Nod"})
    void aRenamedPartIsReported(String field, String part, String leftOut) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = ?",
                "\"" + part + "\"", "\"" + part + "Renamed\"", field);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(leftOut));
        assertThat(game.treaties().all()).noneMatch(treaty -> treaty.ref().key().equals(leftOut));
    }

    /** A treaty can lack these, so only a file in which none has them says that something is wrong. */
    @ParameterizedTest(name = "{1} of {0}")
    @CsvSource({
            "treatyPrice, most, highest price of a treaty",
            "treatyTerms, factions, a treaty",
            "treatyTerms, givenBy, way to get what a treaty asks for",
            "treatyTerms, era, Era in which one gets what a treaty asks for",
            "treatyTerms, warScore, war score that a treaty asks for"})
    void aPartThatNoTreatyHasIsReported(String field, String part, String reported) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = ?",
                "\"" + part + "\"", "\"" + part + "Renamed\"", field);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    @Test
    void aRenamedPlaceOfWhatATreatyAsksForIsReported() {
        TestGameFile.change(file, "UPDATE derived_links SET place = replace(place, 'records', 'things') WHERE field = 'treatyTerms'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("thing that a treaty asks for"));
    }

    /** Without its number a row would say that such a war can be free. */
    @ParameterizedTest
    @CsvSource({"RangeMin, 90", "RangeMax, null", "RangeMaxType, 0"})
    void aTreatyThatAsksForAnOpinionWithoutAnEndIsLeftOut(String part, String value) {
        TestGameFile.change(file, "UPDATE records SET json = json_set(json, '$.' || ?, json(?)) WHERE path LIKE '%/Opinion_Frosty.json'", part, value);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Treaty_Loud_Bell"));
        assertThat(game.treaties().all()).noneMatch(treaty -> treaty.ref().name().equals("Loud Bell"));
    }

    @ParameterizedTest
    @CsvSource({"TargetDiplomaticState, treaty that brings a truce", "TruceDuration, treaty that brings a truce"})
    void aTruceWithoutItsLengthIsReported(String part, String reported) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, 'Renamed')", part);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    @Test
    void aRenamedPlaceOfTheTraitInAPriceIsReported() {
        TestGameFile.change(file, "UPDATE derived_links SET place = replace(place, 'records', 'things') WHERE field = 'treatyPrice'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("faction that pays another price for a treaty"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"IsBilateral", "IsTemporary", "Duration"})
    void aTreatyThatDoesNotSayHowLongItLastsIsLeftOut(String fact) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, 'Renamed')", fact);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Treaty_Lamp_Loan"));
        assertThat(game.treaties().all()).noneMatch(treaty -> treaty.ref().name().equals("Lamp Loan"));
    }

    /** The one treaty whose lines say the opposite of its text. Neither its page nor a tooltip shows them. */
    @Test
    void theLinesOfCoralSiphonAreNotKnown() {
        for (String table : List.of("derived_fields", "derived_links", "records")) {
            TestGameFile.change(file, "UPDATE " + table + " SET path = ? WHERE path = 'TreatyDefinition/Treaty_Lamp_Loan.json'",
                    EffectReader.TURNED_ROUND);
        }
        TestGameFile.change(file, "UPDATE derived_links SET to_path = ? WHERE to_path = 'TreatyDefinition/Treaty_Lamp_Loan.json'", EffectReader.TURNED_ROUND);
        TestGameFile.change(file, "UPDATE edges SET from_path = ? WHERE from_path = 'TreatyDefinition/Treaty_Lamp_Loan.json'",
                EffectReader.TURNED_ROUND);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).isEmpty();
        Treaty siphon = game.treaties().all().stream().filter(treaty -> treaty.ref().name().equals("Lamp Loan")).findFirst().orElseThrow();
        assertThat(siphon.effects()).isEmpty();
        assertThat(siphon.notCertain()).containsExactly("Not certain who gets the Dust.");
        assertThat(game.things().find(siphon.ref().key()).orElseThrow().effects()).isEmpty();
    }

    @Test
    void aDamagedTreatyTakesOnlyItselfAway() {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'treatyPrice' AND path LIKE '%Treaty_Polite_Nod.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Treaty_Polite_Nod");
        assertThat(game.treaties().all()).extracting(treaty -> treaty.ref().name()).containsExactly("Cold Porridge", "Lamp Loan", "Loud Bell");
    }
}
