package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.codex.CouncilPeople;
import ewshop.domain.codex.CouncilPeople.RandomNotables;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class CodexReaderTest {
    private final Path file = TestGameFile.create();

    @ParameterizedTest
    @ValueSource(strings = {"/AttackSkill/", "/UnitClass/", "/CouncilorEffect/", "/PartnerEffect/", "/TraitReferences/", "/ProtectorateTraits/",
            "/Population/", "/PopulationToAddDefinition/", "/RelatedStatuses/",
            "/ObservatoryStatusToApply/", "/CityStatus/", "/ForcedToHomelessPopulationStatus/",
            "/OtherAcceptedTreatyStatus/", "/OtherCancelledTreatyStatus/", "/InhibitedByStatus/"})
    void aRenamedLinkIsReported(String field) {
        TestGameFile.change(file, "UPDATE edges SET json_pointer = '/Renamed' WHERE json_pointer LIKE ? || '%'", field);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("Has Atelier renamed it?"));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "battleEffects    | \"addStatus\"    | called addStatus",
            "battleEffects    | \"removeStatus\" | called removeStatus",
            "battleEffects    | \"receivers\"    | has no",
            "battleEffects    | \"teleport\"     | called teleport",
            "traitWindows     | \"customFaction\" | price of a trait",
            "statusScope      | \"receiver\"     | Status_Dazzled",
            "statusPolarity   | \"polarity\"     | Status_Dazzled",
            "statusDuration   | \"mode\"         | Status_Dazzled",
            "statusScope      | Settlement       | does not know the word",
            "statusDuration   | finite           | does not know the word"})
    void aWordThatTheSiteDoesNotKnowAnyMoreIsReported(String field, String word, String reported) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, upper(?)) WHERE field = ?", word, word, field);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', value = {
            "UPDATE records SET asset_type = NULL                                            | rule of battle",
            "UPDATE derived_fields SET field = 'x' WHERE field = 'victoryCondition'          | victoryCondition",
            "UPDATE derived_links SET place = replace(place, '$', 'x') WHERE field = 'victoryPath' | trait of a path to victory",
            "DELETE FROM edges WHERE from_category IN ('MonsoonThemeDefinitions', 'PublicOpinionEffectEventDefinition') | status that the game sets by itself",
            "DELETE FROM edges WHERE from_category = 'UnitAbilityEventDefinition'            | status that an ability brings when something happens",
            "UPDATE edges SET json_pointer = 'x' WHERE from_category = 'ActionTypeUIMappers' | action that has to be unlocked",
            "UPDATE edges SET proof = 'x' WHERE to_category = 'PublicOpinionStatusDefinition' | opinion of a faction from the start",
            "UPDATE records SET json = replace(json, 'VisionRange', 'Sight')                 | Vision Range of a unit",
            "UPDATE records SET json = replace(json, 'BaseFoodCost', 'Price')                | Food that a population costs"})
    void somethingThatIsGoneFromTheFileIsReported(String change, String reported) {
        TestGameFile.change(file, change);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    /** 512 stands for nobody that the site knows. The rest of the Codex goes on without this part. */
    @Test
    void anEffectOnSomebodyUnknownIsLeftOutWithItsPart() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.groups[0].effects[1].receivers.code', 513)"
                + " WHERE key = 'Part_Flash' AND field = 'battleEffects'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Part_Flash", "receivers", "513");
        assertThat(givers(game, "Dazzled")).isEmpty();
        assertThat(givers(game, "Shaded")).containsExactly("Wide Hat");
    }

    /** SQLite and the readers stop at such a value. What stands beside it is still read, and the site starts. */
    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "derived_fields SET value = json_set(value, '$.groups[0].onlyIf.conditions[0].plain', '') WHERE key = 'Part_Bully' AND field = 'battleEffects'"
                    + " | Part_Bully.json, condition about a thing",
            "derived_fields SET value = json_set(value, '$.value', 'much') WHERE key = 'Modifier_Hush' AND field = 'costModifier'"
                    + " | Modifier_Hush.json, costModifier",
            "records SET json = json_set(json, '$.Effects[0].PropertyEffects[0].ConstantStack[0].RawValue', 'much') WHERE key = 'Effect_Bully'"
                    + " | Effect_Bully.json, number of an effect",
            "records SET json = substr(json, 2) WHERE key = 'Effect_Bully' | Effect_Bully.json, record",
            "records SET json = substr(json, 2) WHERE key = 'Effect_Honey_Slots' | Effect_Honey_Slots.json, record"})
    void aDamagedValueTakesOnlyItsRecordAway(String change, String reported) {
        TestGameFile.change(file, "UPDATE " + change);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
        assertThat(game.codex().values()).isNotEmpty();
        assertThat(game.codex().relations()).extracting(Relation::way).contains(Way.ASKS_FOR);
    }

    /** Such a place stops the query for all of them. */
    @Test
    void aDamagedPlaceOfAConditionDoesNotStopTheStart() {
        TestGameFile.change(file, "UPDATE derived_links SET place = '$.groups[0.onlyIf.conditions[0].status'"
                + " WHERE path LIKE '%/Part_Bully.json' AND place = '$.groups[0].onlyIf.conditions[0].status'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("What asks for things");
        assertThat(game.codex().relations()).extracting(Relation::way).contains(Way.HAS).doesNotContain(Way.ASKS_FOR);
    }

    @Test
    void aGiftOfANewSortIsReportedAndNobodyIsSaidToHaveIt() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'SimulationEventEffect_ApplyUnitAbilityOnHero',"
                + " 'SimulationEventEffect_LendUnitAbility') WHERE key = 'Skill_Swing' AND field = 'gives'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Skill_Swing", "LendUnitAbility"));
        assertThat(relations(game, "Lantern Swing", Way.HAS).map(Ref::key)).doesNotContain("Skill_Swing");
    }

    /** The event at dusk takes the Broth away before it wakes everybody. Only the last effect before a status is about it. */
    @Test
    void whatHappensToAStatusStandsBeforeIt() {
        GameData game = GameFile.read(file);

        assertThat(givers(game, "Wide Awake")).contains("Wide Hat");
        assertThat(givers(game, "Broth")).doesNotContain("Wide Hat");
    }

    /** The event says turns of its own for one status, and leaves them to the other one. */
    @Test
    void theTurnsOfAStatusCanComeFromTheEventThatBringsIt() {
        GameData game = GameFile.read(file);

        assertThat(turns(game, "Wide Awake", "Wide Hat")).containsExactly(Optional.of(3));
        assertThat(turns(game, "Night Shift", "Wide Hat")).containsExactly(Optional.empty());
    }

    /** Pike has a page, so his relation says it. The Slipperer has none. */
    @Test
    void whoHasAnEffectInTheCouncilWithoutAPageIsRead() {
        GameData game = GameFile.read(file);

        Ref owls = game.things().find("Faction_Owl").orElseThrow().ref();
        assertThat(council(game, "Candlelight")).isEqualTo(new CouncilPeople(List.of(new RandomNotables(2, Optional.empty(), Optional.of(owls))), List.of()));
        assertThat(council(game, "Oil for All").random()).containsExactly(new RandomNotables(1, Optional.of(owls), Optional.empty()),
                new RandomNotables(3, Optional.empty(), Optional.empty()));
        assertThat(council(game, "Oil for All").heroes()).singleElement().satisfies(hero -> {
            assertThat(hero.name()).isEqualTo("The Slipperer");
            assertThat(hero.quest().name()).isEqualTo("Afraid of the Dark");
            assertThat(hero.answer()).contains("Light a candle");
        });
    }

    @ParameterizedTest(name = "{2}")
    @CsvSource(delimiter = '|', value = {
            "This Era or later | Only this Era | does not know the Eras Only this Era",
            "both              | none          | has no words for",
            "\"empireHas\": true | \"empireHas\": false | has no words for"})
    void aRandomNotableWhoseRuleIsNewIsReportedAndNotSaid(String word, String other, String reported) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = 'councilorSources' AND key = 'Council_Oil'",
                word, other);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Council_Oil", reported);
        assertThat(game.codex().council()).hasSize(1);
    }

    /** One of the two factions of the rule is another one, or two factions begin with what it asks for. */
    @ParameterizedTest
    @ValueSource(strings = {"UPDATE derived_links SET to_path = 'FactionAffinity/Affinity_Reed.json' WHERE place = '$.random[0].factions.empireTrait'",
            "UPDATE derived_links SET to_path = 'FactionTrait/Trait_No_Guests.json' WHERE place LIKE '$.random[0].factions.%'"})
    void aRuleThatIsNotAboutOneFactionIsReportedAndNotSaid(String change) {
        TestGameFile.change(file, change);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).hasSize(2).allSatisfy(what -> assertThat(what).contains("does not name one faction"));
        assertThat(game.codex().council()).isEmpty();
    }

    private static CouncilPeople council(GameData game, String effect) {
        return game.codex().council().entrySet().stream().filter(one -> one.getKey().name().equals(effect)).findFirst().orElseThrow().getValue();
    }

    private static Stream<Optional<Integer>> turns(GameData game, String status, String giver) {
        return game.codex().relations().stream().filter(one -> one.of().name().equals(status) && one.by().name().equals(giver)).map(Relation::turns);
    }

    private static Stream<String> givers(GameData game, String status) {
        return relations(game, status, Way.GIVES).map(Ref::name);
    }

    private static Stream<Ref> relations(GameData game, String of, Way way) {
        return game.codex().relations().stream().filter(one -> one.way() == way && one.of().name().equals(of)).map(Relation::by);
    }
}
