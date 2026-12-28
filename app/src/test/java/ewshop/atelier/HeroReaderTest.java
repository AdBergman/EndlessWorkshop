package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.GameData;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What happens with heroes and skills that cannot be read. */
class HeroReaderTest {
    private final Path file = TestGameFile.create();

    @ParameterizedTest(name = "{2}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "heroStart   | `\"HealthPoints\"`       | `\"Vigour\"`                | has no health",
            "heroStart   | `\"value\":120`          | `\"value\":120.5`           | Rounding necessary",
            "heroStart   | `18,\"perLevel\":1`      | `18,\"perLevel\":2`         | grows in another way",
            "sources     | market                   | auction                     | does not know the word auction",
            "attackRange | tiles                    | hexes                       | attackRange"})
    void aHeroThatCannotBeReadIsLeftOutAndNeverGetsAnotherNumber(String field, String old, String changed, String reported) {
        change("Hero_Ember", field, old, changed);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Hero_Ember", reported);
        assertThat(heroesOf(game)).containsExactly("Old Pike");
    }

    @Test
    void aHeroWhoseClassHasNoNameIsLeftOut() {
        change("HeroClass_Net", "visibility", "public", "internal");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Hero_Pike", "heroClass"));
        assertThat(heroesOf(game)).containsExactly("Ember");
    }

    @Test
    void aSkillWithTwoLevelsIsLeftOut() {
        change("Skill_Swing", "heroSkill", "\"tierNumber\": 4, \"level\": 0", "\"tierNumber\": 4, \"level\": 8");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Skill_Swing", "more than one level"));
        assertThat(game.heroes().skills()).extracting(skill -> skill.ref().name()).containsExactly("Idle Hum", "Wide Swing");
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({"'\"range\": 0', '\"range\": null'", "'\"useUnitRange\": false', '\"useUnitRange\": null'"})
    void aSkillThatDoesNotSayHowFarItReachesIsLeftOut(String old, String changed) {
        change("Active_Swing", "battleSkillRange", old, changed);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Skill_Swing"))
                .allSatisfy(what -> assertThat(what).containsAnyOf("Active_Swing", "Skill_Swing"));
        assertThat(game.heroes().skills()).extracting(skill -> skill.ref().name()).containsExactly("Idle Hum", "Wide Swing");
    }

    @Test
    void aTreeOfAnUnknownTypeIsLeftOut() {
        change("Skill_Swing", "heroSkill", "\"faction\"", "\"guild\"");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Tree_Lantern", "does not know the word guild");
        assertThat(game.heroes().trees()).hasSize(1);
    }

    @Test
    void aCouncilorEffectWithoutASeatIsReported() {
        TestGameFile.change(file, "DELETE FROM texts WHERE text_key = '%SeatDevelopment'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("Council_Oil", "seat");
    }

    @Test
    void hirePricesThatDoNotCountFromZeroAreNotKnown() {
        change("Hire", "hirePrice", "\"hiredBefore\": 0", "\"hiredBefore\": 5");

        GameData game = GameFile.read(file);

        assertThat(game.heroes().hirePrices()).isNull();
        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Hire", "from 0"));
    }

    /** These are links in the records themselves, not fields that Atelier wrote. */
    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "/Traits/%               | trait of a hero",
            "/OwnAbilityReferences/% | ability of its own",
            "%BattleSkillReference%  | hero skill that is used in a battle"})
    void aRenamedPartOfAllRecordsIsReported(String pointer, String reported) {
        TestGameFile.change(file, "UPDATE edges SET json_pointer = '/Renamed' WHERE json_pointer LIKE ?", pointer);

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains(reported);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({"faction, faction of a skill tree", "class, class of a skill tree"})
    void aRenamedPartOfAllPlacesOfSkillsIsReported(String part, String reported) {
        TestGameFile.change(file, "UPDATE derived_links SET place = replace(place, ?, 'renamed') WHERE field = 'heroSkill'", part);

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains(reported);
    }

    @Test
    void aMissingExplanationOfAnAttributeIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET path = replace(path, 'IntellectTrad', 'WitTrad') WHERE key = 'UnitAbility_Hero_IntellectTrad'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("UnitAbility_Hero_IntellectTrad");
        assertThat(game.heroes().attributes()).hasSize(3);
    }

    private void change(String key, String field, String old, String changed) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE key = ? AND field = ?", old, changed, key, field);
    }

    private static List<String> heroesOf(GameData game) {
        return game.heroes().heroes().stream().map(hero -> hero.ref().name()).toList();
    }
}
