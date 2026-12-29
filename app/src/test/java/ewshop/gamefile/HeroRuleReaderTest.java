package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.domain.HeroRules;
import ewshop.domain.HeroRules.Seat;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** A rule that the site cannot read is not known, and that is reported. The other rules stay. */
class HeroRuleReaderTest {
    private static final Map<String, Function<HeroRules, Object>> RULES = Map.of(
            "needs", rules -> rules.mercenaries().needs(), "level", rules -> rules.mercenaries().level(),
            "upkeep", rules -> rules.mercenaries().upkeep(), "seatChange", HeroRules::seatChange, "havenLevel", HeroRules::havenLevel);

    private final Path file = TestGameFile.create();

    @ParameterizedTest(name = "{0}: {2}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "level      | `11, 2, 10, 1]`                    | `11, 2, 10, 0]`                  | level of a hero on the market",
            "level      | `RecessNumber`                     | `EraLevel`                       | level of a hero on the market",
            "level      | `3000`                             | `3500`                           | Rounding necessary",
            "upkeep     | `9, 2, 0]`                         | `9, 2, 1]`                       | upkeep of a hero from the market",
            "upkeep     | `\"PropertyLocalName\": [\"Level\"]` | `\"PropertyLocalName\": [\"Age\"]` | upkeep of a hero from the market",
            "upkeep     | `\"Validations\": []`              | `\"Validations\": [\"Tag\"]`       | upkeep of a hero from the market",
            "havenLevel | `PartnerDenHeroLevelThreshold`     | `HavenLevel`                     | level that a hero needs for a Haven"})
    void aRecordThatTheSiteDoesNotUnderstandGivesNoNumber(String rule, String old, String changed, String reported) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, ?) WHERE path LIKE 'Hero%'", old, changed);

        onlyThisIsNotKnown(rule, reported);
    }

    @ParameterizedTest(name = "{0}: {1}")
    @CsvSource(delimiter = '|', value = {
            "seatChange | UPDATE derived_fields SET value = replace(value, 'councilReassignment', 'seats') WHERE field = 'basePrices' | in the Council",
            "seatChange | UPDATE derived_fields SET value = replace(value, 'perEarlier', 'each') WHERE field = 'basePrices'           | in the Council",
            "seatChange | UPDATE derived_fields SET value = replace(value, 'Dust', 'Influence') WHERE value LIKE '%councilReassign%' | in the Council",
            "needs      | DELETE FROM edges WHERE to_key LIKE '%MercenariesUnlock'                                                    | opens the market"})
    void aRuleThatIsGoneIsNotKnown(String rule, String change, String reported) {
        TestGameFile.change(file, change);

        onlyThisIsNotKnown(rule, reported);
    }

    private void onlyThisIsNotKnown(String rule, String reported) {
        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains(reported);
        assertThat(RULES).allSatisfy((name, read) -> assertThat(Objects.isNull(read.apply(game.heroes().rules()))).as(name).isEqualTo(name.equals(rule)));
    }

    @Test
    void aSeatThatDoesNotSayForWhomItIsIsLeftOutAndNeverForEverybody() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '[\"Faction_Owl\"]', 'null') WHERE field = 'seatAccess'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Seat_Dream", "who can have it");
        assertThat(game.heroes().rules().seats()).extracting(Seat::name).containsExactly("Seat of the Oil");
    }

    @Test
    void whenNoSeatWaitsForAMonsoonAnyMoreThatIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'MonsoonCount', 'RainCount') WHERE field = 'seatAccess'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("Monsoon that opens a seat");
    }

    @Test
    void aDeedThatDoesNotSayHowManyHeroesItOffersIsLeftOut() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '\"amount\"', '\"number\"') WHERE key = 'Deed_First' AND field = 'gives'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Deed_First", "Hero Draft");
        assertThat(game.heroes().rules().drafts()).hasSize(1);
    }
}
