package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.domain.Treaty;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class TreatyReaderTest {
    private final Path file = TestGameFile.create();

    /** Without its words a rule would look like no rule at all. */
    @ParameterizedTest(name = "{1} of {0}")
    @CsvSource({
            "treatyPrice, use, Declaration_Compliment",
            "treatyPrice, canCancel, Declaration_UnjustifiedWar",
            "treatyPrice, cancel, Treaty_Lamp_Loan",
            "treatyPrice, base, Declaration_Compliment",
            "treatyPrice, perOpinion, Declaration_Compliment",
            "treatyPrice, lowest, Declaration_Compliment",
            "treatyPrice, highest, Declaration_Compliment",
            "treatyPrice, changes, Declaration_Compliment",
            "treatyPrice, plain, Treaty_Lamp_Loan",
            "treatyTerms, plain, Treaty_Lamp_Loan",
            "treatyTerms, side, Treaty_Lamp_Loan",
            "treatyTerms, absent, Treaty_Lamp_Loan",
            "treatyTerms, orElse, Declaration_Compliment",
            "treatyTerms, eitherWay, Declaration_Compliment",
            "treatyTerms, ends, Declaration_UnjustifiedWar",
            "treatyTerms, type, Treaty_JointMilitary",
            "treatyPrice, type, Treaty_JointMilitary",
            "forbiddenRelations, relations, Declaration_Compliment"})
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

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Treaty_JointMilitary"));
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
    @ValueSource(strings = {"IsBilateral", "IsTemporary", "IsInstant", "Duration"})
    void aTreatyThatDoesNotSayHowLongItLastsIsLeftOut(String fact) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, 'Renamed')", fact);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Treaty_Lamp_Loan"));
        assertThat(game.treaties().all()).noneMatch(treaty -> treaty.ref().name().equals("Lamp Loan"));
    }

    /** The file calls the empire that a list of effects is for the initiator, also in the list for the other one. */
    @Test
    void aTreatyAboutCoralSaysWhoGainsAndWhoLoses() {
        Treaty bell = loudBell();

        assertThat(bell.effects().getFirst().really().orElseThrow().amount())
                .isEqualTo("+1.5 Dust for you and −3 Influence for the other empire per Coral that the non-Aspect empire exploits");
        assertThat(bell.effects().getFirst().words()).isEqualTo("+1.5 Loud Bell per Coral");
        assertThat(bell.effects().getLast().words()).isEqualTo("+50% for the one who has the trait Sweet Talk");
    }

    @Test
    void theSameForBothIsSaidOnce() {
        TestGameFile.change(file, "UPDATE derived_links SET to_path = ? WHERE to_path = ?", "TreatyDescriptorDefinition/Effect_Echo.json",
                "TreatyDescriptorDefinition/Effect_Headache.json");

        assertThat(loudBell().effects().getFirst().really().orElseThrow().amount())
                .isEqualTo("+1.5 Dust for each of you per Coral that the non-Aspect empire exploits");
    }

    private Treaty loudBell() {
        return GameFile.read(file).treaties().all().stream().filter(treaty -> treaty.ref().name().equals("Loud Bell")).findFirst().orElseThrow();
    }

    @ParameterizedTest(name = "{1} in {0}")
    @CsvSource({
            "records, CoralExploitedByNonAspectCount, treaty that brings something for Coral",
            "records, EchoModifier, trait that raises what a treaty brings",
            "edges, TreatyStatus/, treaty that changes public opinion (theirs)",
            "records, SimulationEvent_, treaty that changes public opinion (others)",
            "derived_fields, surrender, price of a surrender",
            "derived_fields, diplomatic, discount on treaties"})
    void whatNoTreatyHasIsReported(String table, String part, String reported) {
        String column = switch (table) {
            case "records" -> "json";
            case "edges" -> "json_pointer";
            default -> "value";
        };
        String where = part.equals("EchoModifier") ? " WHERE path LIKE 'FactionTrait%'" : "";
        TestGameFile.change(file, "UPDATE " + table + " SET " + column + " = replace(" + column + ", ?, 'Renamed')" + where, part);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    @Test
    void aDamagedTreatyTakesOnlyItselfAway() {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'treatyPrice' AND path LIKE '%Declaration_Compliment.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Declaration_Compliment");
        assertThat(game.treaties().all()).extracting(treaty -> treaty.ref().name()).containsExactly("Cold Porridge", "Lamp Loan", "Loud Bell");
    }
}
