package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.GameData;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Quest;
import ewshop.core.quest.Task;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** How the quests are read from another file than the usual one. The answers themselves are in {@code QuestsControllerTest}. */
class QuestReaderTest {
    private Path file;

    @BeforeEach
    void makeAFile() {
        file = TestGameFile.create();
    }

    private void change(String quest, String old, String now) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = 'questFlow' AND key = ?", old, now, quest);
    }

    private void rename(String part) {
        TestGameFile.change(file, """
                UPDATE derived_fields SET value = replace(value, ?, '"renamed":') WHERE field IN ('questFlow', 'narrativeEvent')
                """, "\"" + part + "\":");
    }

    private static Optional<Quest> quest(GameData game, String key) {
        return game.quests().quests().stream().filter(quest -> quest.ref().key().equals(key)).findFirst();
    }

    private static List<Task> tasks(GameData game, String quest) {
        return quest(game, quest).orElseThrow().answers().getFirst().tasks();
    }

    private static Stream<Outcome> outcomes(GameData game, String quest) {
        return quest(game, quest).orElseThrow().answers().stream().flatMap(answer -> answer.gives().stream())
                .flatMap(gives -> Stream.concat(gives.shown().stream(), gives.notShown().stream()));
    }

    @Test
    void nothingIsLeftOut() {
        assertThat(GameFile.read(file).leftOut()).isEmpty();
    }

    /** No answer would look wrong, only empty. */
    @ParameterizedTest
    @ValueSource(strings = {"opening", "chapter", "choice", "customFaction", "endings", "factions", "objective", "startDialog", "endDialog", "onlyIf",
            "picks", "sentence", "price", "plain", "field", "amount", "atRunTime", "never", "level", "on", "turns", "permanent", "armyOf", "oneOf",
            "openUnits", "when", "notice", "value", "share", "formula", "words", "nothing", "speaker", "name", "dependsOn", "onlyFor",
            "onlyWith", "otherForms", "wait", "fromStart", "raisedBy", "description", "dialog", "closedTo", "notChecked"})
    void aPartThatNoQuestHasAnyMoreIsReported(String part) {
        rename(part);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).containsPattern("\\." + part + "\\b|\\.pause"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"choices", "windows", "buttons", "steps", "opens", "objectiveState", "completion", "weight", "hidden",
            "failureConditions", "rewards", "conditionalRewards", "hiddenRewards", "effect", "shown", "records", "conditions",
            "absent", "side", "kind", "result", "traits", "trigger", "answers", "effects", "event", "again", "other"})
    void aQuestWithoutAPartThatAllHaveIsLeftOut(String part) {
        rename(part);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(" has no ", "." + part));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            ".next           | quest that leads to another one",
            ".fail           | quest that somebody gets who fails",
            ".trigger        | event that brings a quest",
            "].key           | record behind what a quest brings",
            ".formula        | rule behind an amount in a quest",
            ".record         | record behind what a task costs",
            ".records[0]     | record behind a word of a task"})
    void linksUnderANewNameAreReported(String place, String reported) {
        TestGameFile.change(file, """
                UPDATE derived_links SET place = place || 'Renamed' WHERE field = 'questFlow' AND substr(place, -length(?1)) = ?1
                """, place);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "Story_Reed_3_Open | `\"armyOf\":\"enemy\"`       | pirates",
            "Story_Reed_2_Loud | `\"what\":\"money\"`         | feathers",
            "Quest_Marsh_1     | `\"result\":\"failed\"`      | shrugged",
            "Story_Reed_1      | `\"dependsOn\":\"leader\"`   | weather"})
    void aQuestWithAWordThatTheSiteDoesNotKnowIsLeftOut(String key, String old, String word) {
        change(key, old, old.substring(0, old.indexOf(':')) + ":\"" + word + "\"");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(key, "does not know the word " + word));
        assertThat(quest(game, key)).isEmpty();
    }

    /** It stands in the log, and no key ever stands in an answer. */
    @Test
    void anEffectWithoutAWordIsLeftOutAndTheRestStays() {
        change("Story_Reed_2_Loud", "SimulationEventEffect_LootEquipment", "SimulationEventEffect_PaintTheMoon");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("no words", "SimulationEventEffect_PaintTheMoon");
        assertThat(outcomes(game, "Story_Reed_2_Loud")).extracting(Outcome::sort).contains(Outcome.Sort.STATUS)
                .doesNotContain(Outcome.Sort.EQUIPMENT);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "UPDATE derived_fields SET value = replace(value, 'multiply', 'add') WHERE key = 'Modifier_Hush' | Story_Reed_3 | does not know",
            "UPDATE derived_fields SET value = replace(value, 'EraLevel', 'Weekday') WHERE key = 'Rule_Copper' | Story_Reed_1 | Weekday"})
    void aNumberThatTheSiteDoesNotUnderstandIsNotGuessed(String sql, String key, String reported) {
        TestGameFile.change(file, sql);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(key, reported));
        assertThat(quest(game, key)).isEmpty();
    }

    @Test
    void withoutAWordForGoodOrBadNothingIsSaid() {
        TestGameFile.change(file, """
                UPDATE derived_fields SET value = '{"polarity": "Neither"}' WHERE field = 'statusPolarity' AND key = 'Status_Sulk'
                """);

        assertThat(outcomes(GameFile.read(file), "Story_Reed_2_Loud").filter(one -> one.sort() == Outcome.Sort.STATUS)
                .filter(one -> one.things().getFirst().name().equals("Sulking"))).isNotEmpty().allMatch(one -> one.gain().isEmpty());
    }

    @Test
    void theWayOutSaysNothingWhereOnlyTheGameKnowsWhatDecides() {
        change("Story_Reed_3_Shut", "the Marsh Choir is awake", "the Marsh Choir was marked earlier with a mark the game does not name");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Shut")).noneMatch(task -> task.instead().isPresent());
    }

    /** Here the first one asks for something else than a place, and the second one has a mark besides. */
    @Test
    void theWayOutComesForWantOfAPlaceOnlyWhereOneOfTheOthersNeedsNothingElse() {
        change("Story_Reed_3_Open", "\"type\":\"tile\",\"plain\":\"the tile has a door\"", "\"type\":\"trait\",\"plain\":\"the tile has a door\"");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).noneMatch(task -> task.instead().isPresent());
    }

    @Test
    void anArmyThatAQuestSendsAgainstThePlayerIsAnEnemy() {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, '\"AITarget\", \"Data\": \"\"', '\"AITarget\", \"Data\": \"TheArmy\"') "
                + "WHERE path LIKE 'ChoiceDefinition/%'");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open").getLast().gives().orElseThrow().shown())
                .extracting(Outcome::sort).containsExactly(Outcome.Sort.ENEMY_ARMY);
    }

    @Test
    void anArmyWithoutATargetInAnyEventIsReported() {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, 'AITarget', 'Aim')");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("army that an event sends against somebody");
    }

    @Test
    void aHeroOfTheWorldWithoutHisQuestIsReported() {
        TestGameFile.change(file, "DELETE FROM edges WHERE json_pointer LIKE '/RecruitmentQuest/%'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("Hero of the world");
    }

    /** One of them is for nobody who has less, so the numbers are two tasks. */
    @Test
    void numbersWithoutAConditionAreTwoTasks() {
        change("Story_Reed_1", "at least 3 Wicks\",\"absent\":false", "at least 3 Wicks\",\"absent\":true");

        assertThat(tasks(GameFile.read(file), "Story_Reed_1")).hasSize(2).allMatch(task -> task.numbers().isEmpty());
    }

    @Test
    void aStoryWithADamagedQuestDoesNotTakeTheOthersAway() {
        change("Story_Reed_2_Loud", "\"weight\":", "\"renamed\":");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Story_Reed_2_Loud", "weight"));
        assertThat(game.quests().stories()).hasSize(3);
        assertThat(quest(game, "Story_Reed_1").orElseThrow().place()).isPresent();
    }

    @Test
    void anOldLinkToAQuestWithoutANameLeadsNowhere() {
        TestGameFile.change(file, "DELETE FROM texts WHERE text_key = '%Side_Reed_Again title'");

        GameData game = GameFile.read(file);

        assertThat(tasks(game, "Story_Reed_2_Loud").getFirst().ifItFails()).isEmpty();
        assertThat(quest(game, "Side_Reed_Again")).isEmpty();
    }
}
