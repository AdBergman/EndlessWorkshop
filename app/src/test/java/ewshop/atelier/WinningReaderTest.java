package ewshop.atelier;

import static java.util.stream.Collectors.joining;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.GameData;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Winning;
import ewshop.core.Winning.Condition;
import ewshop.core.Winning.Path;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What the site cannot read about winning is not known or left out, always reported, and never wrong. */
class WinningReaderTest {
    private static final Map<String, Function<Winning, Object>> PARTS = Map.of(
            "hold", winning -> winning.turnsToHold() == null,
            "rule", winning -> condition(winning, "Goal_Choirs").byMap().orElseThrow().rule() == null,
            "reckoning", winning -> winning.reckoning() == null,
            "turns", winning -> winning.maps().stream().allMatch(map -> map.tidefalls() == null),
            "text", winning -> condition(winning, "Goal_Owls").text() == null);

    private final java.nio.file.Path file = TestGameFile.create();

    @ParameterizedTest(name = "{0}: {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "hold      | UPDATE derived_fields SET value = replace(value, '8 per', '9 per') WHERE field = 'victoryCondition' AND key = 'Goal_Owls' | single number of turns",
            "hold      | UPDATE derived_fields SET value = replace(value, 'per Game Speed', 'turns') WHERE field = 'victoryCondition'               | single number of turns",
            "rule      | UPDATE derived_fields SET value = replace(value, '1.2 ×', '0.8 ×') WHERE field = 'targetText'                               | does not understand",
            "rule      | UPDATE derived_fields SET value = replace(value, '^ 0.5', '^ 0.9') WHERE field = 'targetText'                               | does not understand",
            "reckoning | UPDATE derived_fields SET value = replace(value, 'RecessCount', 'Turn') WHERE field = 'narrativeEvent'                     | asks for a victory path",
            "turns     | UPDATE records SET json = replace(json, 'SelectedRecessSetting', 'Tide') WHERE key = 'GameOption_MapArchetype'              | turn of a Tidefall",
            "text      | DELETE FROM derived_fields WHERE field = 'targetText' AND key = 'Goal_Owls'                                                | Goal_Owls"})
    void whatTheFileDoesNotSayIsNotKnown(String part, String change, String reported) {
        TestGameFile.change(file, change);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains(reported);
        assertThat(PARTS).allSatisfy((name, isUnknown) -> assertThat(isUnknown.apply(game.winning())).as(name).isEqualTo(name.equals(part)));
    }

    @Test
    void aPriceThatGrowsHasNoSum() {
        TestGameFile.change(file, """
                UPDATE edges SET to_path = 'DistrictDefinition/District_Post.json' WHERE from_path LIKE 'EndDefinition/%' AND to_path LIKE '%Torch.json'
                """);

        assertThat(condition(GameFile.read(file).winning(), "Goal_Torches").monument().orElseThrow().price()).isNull();
    }

    /** Industry and Dust share a row of the page, most prices share one, and Heroes share one with the other units. */
    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "`+((0.1 × 2 ^ Era × 12 ÷ (the larger of 12 and Territories)) × 100)% [Dust` | `+((0.2 × 2 ^ Era × 12 ÷ (the larger of 12 and Territories)) × 100)% [Dust` | more than one number",
            "`+25% [Damage] Damage on non-Hero`         | `+30% [Damage] Damage on non-Hero`           | more than one number",
            "`\"LuxuryCostMultiplier\",\"factor\":1.5`     | `\"LuxuryCostMultiplier\",\"factor\":1.25`      | more than one number",
            "`\"value\":0.8,\"target\":{\"names\":[\"Tag_D` | `\"value\":0.9,\"target\":{\"names\":[\"Tag_D` | more than one number",
            "Tag_District_Tier1                         | Tag_Moth                                     | in another way than the page says"})
    void twoNumbersWhereThePageShowsOneAreLeftOut(String old, String changed, String reported) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field IN ('difficulty', 'gameSpeed', 'costModifier')", old, changed);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(one -> assertThat(one).contains(reported));
        assertThat(game.winning().difficulties().size() + game.winning().speeds().size()).isEqualTo(4);
    }

    @Test
    void aBonusThatThePageDoesNotShowIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Fame on Cities', 'Fame on Ships') WHERE field = 'difficulty'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("does not show: -30% [CultureColored] Fame on Ships");
    }

    /** The search shows only what is listed. It also has a line for each: on which map somebody plays, nobody knows there. */
    @Test
    void onlyTheConditionsOfTheStandardGameAreListed() {
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'victoryCondition' AND key = 'Goal_Owls'");

        Things things = GameFile.read(file).things();

        assertThat(things.find("Goal_Owls").orElseThrow().listed()).isFalse();
        Thing choirs = things.find("Goal_Choirs").orElseThrow();
        assertThat(choirs.listed()).isTrue();
        assertThat(choirs.text().orElseThrow().stream().flatMap(piece -> piece.text().stream()).collect(joining()))
                .isEqualTo("Sing with a number of choirs of your neighbours. How many depends on the map and the number of empires.");
    }

    private static Condition condition(Winning winning, String key) {
        return winning.paths().stream().map(Path::conditions).flatMap(List::stream).filter(one -> one.ref().key().equals(key)).findFirst()
                .orElseThrow();
    }
}
