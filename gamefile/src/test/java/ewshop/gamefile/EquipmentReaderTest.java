package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** What happens with items and loot that cannot be read. */
class EquipmentReaderTest {
    private final Path file = TestGameFile.create();

    @ParameterizedTest(name = "{0} {2}")
    @CsvSource({
            "equipmentClass, EquipmentType_Pet, EquipmentType_Chitin, know the word EquipmentType_Chitin",
            "equipmentClass, Rarity_Common, Rarity_Mythical, know the word HeroEquipmentRarity_Mythical",
            "marketValue, salable, sellable, marketValue",
            "uniqueness, onePerEmpire, onePerWorld, know the word onePerWorld",
            "sources, profile, present, know the word present"})
    void anItemWithAWordThatWeDoNotKnowIsLeftOut(String field, String old, String changed, String reported) {
        change("Equipment_Firefly", field, old, changed);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Equipment_Firefly", reported);
        assertThat(itemsOf(game)).containsExactly("Fishing Rod", "Silver Snuffer");
    }

    @Test
    void anItemThatDoesNotSayHowToGetItIsLeftOut() {
        change("Equipment_Rod", "sources", "from", "ways");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Equipment_Rod", "sources");
        assertThat(itemsOf(game)).containsExactly("Firefly", "Silver Snuffer");
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {
            "UPDATE derived_fields SET value = replace(value, 'foundIn', 'lies') WHERE key = 'Equipment_Rod' AND field = 'sources'",
            "DELETE FROM derived_links WHERE path LIKE '%Equipment_Rod.json' AND place = '$.from[1].key'"})
    void anItemThatDoesNotSayWhereItsLootLiesIsLeftOut(String change) {
        TestGameFile.change(file, change);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Equipment_Rod", "loot");
        assertThat(itemsOf(game)).containsExactly("Firefly", "Silver Snuffer");
    }

    /** The first is not an addition any more. The second is a number that a hero does not have. The third is half a point. */
    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', value = {
            "Strength\", \"ToTargetOperation\": 0 | Strength\", \"ToTargetOperation\": 2 | how much",
            "\"Strength\"                         | \"Appetite\"                         | how much",
            "2000}]}]}]}                          | 2500}]}]}]}                          | Rounding necessary"})
    void anItemWhoseBonusIsNotAPlainNumberIsLeftOut(String old, String changed, String reported) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, ?)"
                + " WHERE path = 'HeroEquipment_Descriptor/Bonus_Snuffer.json'", old, changed);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Equipment_Snuffer", reported);
        assertThat(itemsOf(game)).containsExactly("Firefly", "Fishing Rod");
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({"Cellar_1, fortress, '2}', '3}', not one place", "Chest_Of_A_Quest, curiosity, comes, arrives, comes"})
    void aPlaceWithLootThatCannotBeReadIsLeftOutAndTheItemsKeepTheOthers(String key, String field, String old, String changed, String reported) {
        change(key, field, old, changed);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Loot_", reported);
        assertThat(game.equipment().loot()).hasSize(3);
        assertThat(game.equipment().items()).filteredOn(item -> !item.loot().isEmpty()).hasSize(2)
                .allSatisfy(item -> assertThat(item.loot()).allMatch(place -> place < 3));
    }

    @Test
    void whenNoFortressHasANameAnyMoreThatIsReported() {
        TestGameFile.change(file, "UPDATE derived_links SET place = '$.sort' WHERE field = 'fortress'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("name of a Fortress");
    }

    /** These are links in the records themselves, not fields that Atelier wrote. */
    @ParameterizedTest(name = "{0}")
    @CsvSource({"HeroEquipment_Descriptor, bonus of an item", "UnitAbility, ability of an item"})
    void aRenamedPartOfAllItemsIsReported(String category, String reported) {
        String sql = "UPDATE edges SET to_path = 'Renamed/One.json' WHERE to_category = ? AND from_category = 'EquipmentDefinition'";
        TestGameFile.change(file, sql, category);

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains(reported);
    }

    @Test
    void aSentenceOfTheGameThatIsGoneIsReported() {
        TestGameFile.change(file, "DELETE FROM texts WHERE text_key = '%HeroEquipment_ModeToggle_SellDescription'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("text %HeroEquipment_ModeToggle_SellDescription");
        assertThat(game.equipment().rules().selling()).hasSize(1);
    }

    /** An ability that reaches far and does something else besides has more to say than the range. */
    @Test
    void anAbilityThatDoesMoreThanSetTheRangeStays() {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, '}]}]}', '}]}, {\"TargetProperty\": \"Damage\"}]}') "
                + "WHERE path = 'UnitAbility_Descriptor/Effect_Reach.json'");

        assertThat(GameFile.read(file).equipment().items()).filteredOn(item -> item.ref().name().equals("Fishing Rod"))
                .singleElement().satisfies(rod -> assertThat(rod.abilities()).extracting(Ref::name).contains("Long Reach"));
    }

    @Test
    void aWeaponThatNoClassCanWearIsLeftOutAndNeverForEverybody() {
        TestGameFile.change(file, "DELETE FROM edges WHERE to_key = 'EquipmentType_Bow'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Equipment_Rod", "who wears it");
        assertThat(itemsOf(game)).doesNotContain("Rod").hasSize(2);
    }

    @Test
    void whenNoClassSaysAnyMoreWhatItCanWearTheItemsStayAndThatIsReported() {
        TestGameFile.change(file, "UPDATE edges SET json_pointer = '/Renamed' WHERE json_pointer LIKE '/Available%'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("type of equipment that a class of heroes can wear");
        assertThat(itemsOf(game)).hasSize(3);
    }

    private void change(String key, String field, String old, String changed) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE key = ? AND field = ?", old, changed, key, field);
    }

    private static List<String> itemsOf(GameData game) {
        return game.equipment().items().stream().map(item -> item.ref().name()).toList();
    }
}
