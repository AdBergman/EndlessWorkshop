package ewshop.gamefile;

import static java.util.stream.Collectors.joining;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.assertj.core.api.InstanceOfAssertFactories.LIST;

import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Outcome;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Task;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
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

    private void changeReward(String old, String now) {
        TestGameFile.change(file, "UPDATE derived_links SET to_path = ? WHERE to_path = ? AND field IN ('questFlow', 'narrativeEvent')", now, old);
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

    private List<String> objectives() {
        return GameFile.read(file).quests().quests().stream().flatMap(quest -> quest.answers().stream()).flatMap(answer -> answer.tasks().stream())
                .flatMap(task -> Stream.ofNullable(task.objective())).map(EffectLine::words).toList();
    }

    @Test
    void nothingIsLeftOut() {
        assertThat(GameFile.read(file).leftOut()).isEmpty();
    }

    /** The name of an army can end with the word that the sentence says itself. */
    @Test
    void aSentenceDoesNotSayAWordTwice() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Use action \\\"Hush\\\" and pay', "
                + "'Defeat the <b>Night Watch</b> <a=GameDust>Watch</a>') WHERE field = 'questFlow'");

        assertThat(objectives()).contains("Defeat the Night Watch").noneMatch(words -> words.contains("Watch Watch"));
    }

    /** The file has the names once, and the sentence with a name in it. */
    @Test
    void aTaskCountsWhatItNames() {
        TestGameFile.change(file, "INSERT INTO texts (text_key, text) VALUES ('%Hut', 'Reed House')");
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = 'questFlow'",
                "\"plain\":\"Go to bed\",\"parameters\":[]",
                "\"plain\":\"Build 3 Reed House\",\"parameters\":[{\"key\":\"%Hut\",\"records\":[]}]");

        assertThat(objectives()).contains("Build 3 Reed Houses");
    }

    /** No answer would look wrong, only empty. */
    @ParameterizedTest
    @ValueSource(strings = {"opening", "chapter", "choice", "customFaction", "endings", "factions", "objective", "startDialog", "endDialog", "onlyIf",
            "picks", "sentence", "price", "plain", "field", "amount", "atRunTime", "never", "level", "on", "turns", "permanent", "armyOf", "oneOf",
            "openUnits", "when", "notice", "value", "share", "formula", "words", "nothing", "speaker", "name", "dependsOn", "onlyFor",
            "onlyWith", "otherForms", "wait", "fromStart", "after", "raisedBy", "description", "dialog", "closedTo", "notChecked"})
    void aPartThatNoQuestHasAnyMoreIsReported(String part) {
        rename(part);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).containsPattern("\\." + part + "\\b|\\.pause"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"choices", "windows", "buttons", "steps", "opens", "objectiveState", "completion", "weight", "hidden",
            "failureConditions", "rewards", "conditionalRewards", "hiddenRewards", "effect", "shown", "records", "conditions",
            "absent", "side", "kind", "result", "traits", "trigger", "answers", "effects", "event", "again", "other", "category"})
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

    /** "+1 Soup, Copper Dust" is the third line, and nothing of it is left out. */
    @Test
    void linesThatArePrintedAsOneAreCutTogether() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(replace(value, '+1 Yawns', '+1 [FoodColored] Soup'), '+1 Moss', "
                + "'+1 [DustColored] Dust') WHERE field = 'tooltipLines' AND key = 'Status_Wide_Awake'");

        assertThat(outcomes(GameFile.read(file), "Story_Reed_2_Loud")).filteredOn(Outcome::mixed).singleElement().satisfies(status -> {
            assertThat(status.does()).extracting(EffectLine::words).containsExactly("+4 Songs", "-2 Naps", "+1 Soup", "+1 Copper Dust", "-1 Beds");
            assertThat(status.moreLines()).isZero();
        });
    }

    /** The game tells a tale about each piece of equipment. What it is good for stands with its abilities. */
    @Test
    void equipmentSaysWhatItsAbilitiesDo() {
        changeReward("EquipmentDefinition/Equipment_Rod.json", "EquipmentDefinition/Equipment_Snuffer.json");

        Event storm = GameFile.read(file).quests().events().stream().filter(event -> event.ref().key().equals("Event_Storm"))
                .findFirst().orElseThrow();

        assertThat(storm.answers().getFirst().gives().shown()).singleElement().satisfies(snuffer -> {
            assertThat(snuffer.does()).extracting(EffectLine::words).containsExactly("+10 Tin on Hero", "+2 Strength");
            // "When looked at:" is no effect.
            assertThat(snuffer.moreLines()).isEqualTo(2);
            assertThat(snuffer.text()).isEmpty();
        });
    }

    @Test
    void aTechnologySaysWhatItUnlocks() {
        changeReward("TechnologyDefinition/Tech_Mirror.json", "TechnologyDefinition/Tech_Rope.json");

        assertThat(outcomes(GameFile.read(file), "Quest_Marsh_2").filter(one -> one.sort() == Outcome.Sort.TECHNOLOGY)).singleElement()
                .satisfies(rope -> assertThat(rope.opens()).extracting(Ref::name).containsExactly("Soup Kitchen", "Dim the Lamps"));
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
    void numbersOfDifferentThingsAreTwoTasks() {
        change("Story_Reed_1", "Have at least 5 [Flame] Wicks", "Have at least 5 <a=GameDust>Dust</a>");

        assertThat(tasks(GameFile.read(file), "Story_Reed_1")).hasSize(2).allMatch(task -> task.numbers().isEmpty());
    }

    /** Only the highest number has to hold for a turn, so its sentence has more to fill in. */
    @Test
    void theHighestNumberMayHaveToHoldLongerThanTheOthers() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = "
                + "json_remove(value, '$.choices[0].steps[0].completion[0].sentence.parameters[1]') "
                + "WHERE field = 'questFlow' AND key = 'Story_Reed_1'");

        List<Task> tasks = tasks(GameFile.read(file), "Story_Reed_1");

        assertThat(tasks).singleElement().extracting(Task::numbers)
                .isEqualTo(List.of(new Task.Rung(3, Optional.empty()), new Task.Rung(5, Optional.of(1))));
    }

    /** "Buy 5 Titanium": the field stands in the sentence once with what is bought, and once with the number. */
    @Test
    void aFieldThatAlsoNamesWhatIsCountedStillHasItsNumber() {
        change("Story_Reed_1", "{\"field\":\"Count\",", "{\"field\":\"Count\",\"amount\":null,\"records\":[]},{\"field\":\"Count\",");

        assertThat(tasks(GameFile.read(file), "Story_Reed_1")).singleElement().extracting(Task::numbers).asInstanceOf(LIST)
                .extracting("number").containsExactly(3, 5);
    }

    /** "2 per City" or 2.5 cannot stand in a row of whole numbers, and neither can a number that has to hold for nobody knows how long. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '\'', textBlock = """
            0 | {"words": "2 per City"}
            0 | {"value": 2.5}
            1 | {"words": "2 per City"}
            1 | {"value": 2.5}
            """)
    void whatIsNoWholeNumberIsATaskOfItsOwn(int parameter, String amount) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, "
                + "'$.choices[0].steps[1].completion[0].sentence.parameters[" + parameter + "].amount', json(?)) "
                + "WHERE field = 'questFlow' AND key = 'Story_Reed_1'", amount);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).isEmpty();
        assertThat(tasks(game, "Story_Reed_1")).hasSize(2).allMatch(task -> task.numbers().isEmpty());
    }

    /** The numbers between them are for somebody, so only the ends say who gets none. */
    @ParameterizedTest
    @CsvSource(textBlock = """
            you have at least 2 Wicks, with 2 to 6 Wicks
            , """)
    void whoHasTooLittleOrTooMuchForEveryNumberIsTold(@Nullable String least, @Nullable String told) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.choices[0].steps[0].onlyIf', json(?), "
                + "'$.choices[0].steps[1].onlyIf', json(?)) WHERE field = 'questFlow' AND key = 'Story_Reed_1'",
                least == null ? "null" : conditions(least, "you have less than 3 Wicks"),
                conditions("you have at least 3 Wicks", "you have less than 7 Wicks"));

        Task wicks = tasks(GameFile.read(file), "Story_Reed_1").getFirst();

        assertThat(wicks.numbers()).hasSize(2);
        assertThat(wicks.when()).isEqualTo(Stream.ofNullable(told).toList());
        assertThat(wicks.needs()).isEmpty();
    }

    private static String conditions(String... plain) {
        return "{\"plain\": \"\", \"conditions\": [" + Stream.of(plain)
                .map(one -> "{\"type\": \"count\", \"plain\": \"" + one + "\", \"absent\": false, \"records\": []}")
                .collect(joining(", ")) + "]}";
    }

    @Test
    void aTaskThatNeedsAPlaceCannotAlwaysCome() {
        List<Task> tasks = tasks(GameFile.read(file), "Story_Reed_3_Open");

        assertThat(tasks).allMatch(task -> task.when().isEmpty());
        assertThat(tasks).extracting(Task::needs).containsExactly(List.of("if the tile has a door"),
                List.of("if the tile has a window and the tile was marked earlier"), List.of());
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

    private void askForAnAffinity(String condition, String affinity) {
        TestGameFile.change(file, """
                UPDATE derived_fields SET value = json_set(value, '$.choices[0].steps[0].picks', json(?))
                    WHERE field = 'questFlow' AND key = 'Quest_Marsh_2'
                """, "{\"plain\": \"Only if so\", \"conditions\": [" + condition + "]}");
        TestGameFile.change(file, """
                INSERT INTO derived_links (path, field, place, to_path)
                    VALUES ('QuestDefinition/Quest_Marsh_2.json', 'questFlow', '$.choices[0].steps[0].picks.conditions[0].records[0]', ?)
                """, "FactionAffinity/" + affinity + ".json");
    }

    /** A faction of the player's own can have any affinity that is not ruled out. */
    @Test
    void whomEveryTaskRulesOutDoesNotGetTheQuest() {
        askForAnAffinity("""
                {"type": "empireAffinity", "absent": true, "records": ["Affinity_Owl"],
                    "plain": "the faction of your empire does not have the affinity of the Owl Court"}""", "Affinity_Owl");

        Quest quest = quest(GameFile.read(file), "Quest_Marsh_2").orElseThrow();

        assertThat(quest.factions()).extracting(Ref::key).containsExactlyInAnyOrder("Faction_Lantern", "Faction_Reed");
        assertThat(quest.customFaction()).isTrue();
    }

    @Test
    void whatIsAskedOfAnotherEmpireRulesNobodyOut() {
        askForAnAffinity("""
                {"type": "empireAffinity", "absent": true, "records": ["Affinity_Owl"],
                    "plain": "the faction of the empire the quest picks does not have the affinity of the Owl Court"}""", "Affinity_Owl");

        assertThat(quest(GameFile.read(file), "Quest_Marsh_2").orElseThrow().factions()).isNull();
    }

    @Test
    void anEmpireThatTheQuestPicksIsToldByWhatItHas() {
        change("Story_Reed_2_Loud", "the Hero the quest picks is Old Pike", "the empire the quest picks has the Marsh Choir as a Protectorate");
        change("Story_Reed_2_Loud", "the Hero the quest picks", "the empire the quest picks");

        assertThat(outcomes(GameFile.read(file), "Story_Reed_2_Loud").findFirst().orElseThrow().where())
                .contains("the empire that has the Marsh Choir as a Protectorate");
    }

    /** What the game picks by itself, nobody can look for. That the outcome may not come has to be said all the same. */
    @Test
    void aConditionBetweenTwoPicksHasNoWords() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'somebody listens', ?) WHERE field = 'narrativeEvent'",
                "the settlement of yours the event picked is at most 9 tiles from the territory the event picked");

        List<Optional<String>> words = outcomes(GameFile.read(file), "Quest_Marsh_1").flatMap(outcome -> outcome.onlyIf().stream())
                .map(Outcome.OnlyIf::text).toList();

        assertThat(words).contains(Optional.of("your faction has the affinity of the Reed Folk")).allSatisfy(text ->
                assertThat(text.orElse("")).doesNotContain("picked"));
    }

    /** The event has no window. For the player it is the quest that picks. */
    @Test
    void whatAnEventBringsForAQuestHasTheWordsOfTheQuest() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.answers[0].effects[0].on', json(?)) WHERE path LIKE ?",
                "{\"plain\": \"the settlement of yours the event picked\"}", "%Event_Echo%");

        assertThat(outcomes(GameFile.read(file), "Quest_Marsh_1").flatMap(outcome -> outcome.where().stream()))
                .contains("your settlement chosen by the quest");
    }

    @ParameterizedTest
    @CsvSource(textBlock = """
            the army of yours the event picked,             that army
            each army of yours the event picked,            each of those armies
            the army of the Hero the event picked,          that Hero's army
            the city of another empire the event picked,    that city of another empire
            the army that collected the Curiosity,          the army that collected the Curiosity
            """, quoteCharacter = '|')
    void whatAnEventTellsOfNeedsFewWords(String inTheFile, String onThePage) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.answers[2].effects[0].on', json(?)) WHERE path LIKE ?",
                "{\"plain\": \"" + inTheFile + "\"}", "%Event_Storm%");

        Event storm = GameFile.read(file).quests().events().stream().filter(event -> event.ref().key().equals("Event_Storm"))
                .findFirst().orElseThrow();
        assertThat(storm.answers().get(1).gives().shown()).extracting(Outcome::where).contains(Optional.of(onThePage));
    }

    @Test
    void aTaskIsTheUsualOneIfItIsTwiceAsHeavyAsTheNext() {
        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).noneMatch(Task::mostOften);
        change("Story_Reed_3_Open", "\"weight\":90", "\"weight\":50");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).extracting(Task::mostOften).containsExactly(true, false, false);
    }

    /** The game marks who opened the door, and who has the mark gets the first task, however light the second one is. */
    @Test
    void whatThePlayerDidInTheStepBeforeDecidesAndNothingIsDrawn() {
        boltLeadsToTheOpenDoorToo();
        askForTheMark("Mark_Door");

        Answer answer = quest(GameFile.read(file), "Story_Reed_3_Open").orElseThrow().answers().getFirst();

        assertThat(answer.decided()).isTrue();
        assertThat(answer.tasks()).noneMatch(Task::mostOften).extracting(Task::when).containsExactly(
                List.of("if you completed the objective of “Open the door”"),
                List.of("if you did not complete the objective of “Open the door”"));
    }

    /** Who stands there has opened the door. So one task asks for nothing, and the other one never comes. */
    @Test
    void whatEverybodyDidWhoIsThereIsNoCondition() {
        askForTheMark("Mark_Door");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).singleElement().satisfies(task -> {
            assertThat(EffectLine.words(task.objective())).isEqualTo("Stand at the door");
            assertThat(task.when()).isEmpty();
        });
    }

    @Test
    void whatSeveralStepsMarkNamesAllOfThem() {
        boltLeadsToTheOpenDoorToo();
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.choices[0].tags', "
                + "json('{\"startOn\": [\"Mark_Door\"], \"doneOn\": []}')) "
                + "WHERE field = 'questFlow' AND key IN ('Story_Reed_1_Next', 'Story_Reed_3')");
        askForTheMark("Mark_Door");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open").getFirst().when()).containsExactly("after “Blow it out” or “Open the door”");
    }

    /** No step of the file sets it. */
    @Test
    void aMarkWithoutWordsIsNotKeptSilent() {
        askForTheMark("Mark_Nobody");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).hasSize(2).extracting(Task::when)
                .containsOnly(List.of("if something holds that the file does not explain"));
    }

    /** The quest sets the mark itself when it begins. */
    @Test
    void aQuestThatRulesItselfOutComesOnce() {
        askForTheMark("Mark_Here");
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.choices[0].tags', "
                + "json('{\"startOn\": [\"Mark_Here\"], \"doneOn\": []}')) WHERE field = 'questFlow' AND key = 'Story_Reed_3_Open'");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).extracting(Task::when)
                .containsExactly(List.of("if this quest did not come before"));
    }

    /** The file has it among the conditions for a place, and the page leaves those out beside others. */
    @Test
    void whatThePlayerHasIsNoPlace() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.choices[0].steps[1].picks', json(?)) "
                + "WHERE field = 'questFlow' AND key = 'Story_Reed_3_Open'", """
                {"plain": "", "conditions": [{"type": "count", "plain": "you have more than 3 cities", "absent": false, "records": []},
                {"type": "count", "plain": "you have less than 120 cities", "absent": false, "records": []}]}""");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open")).extracting(Task::when).contains(List.of("with more than 3 cities"));
    }

    private void boltLeadsToTheOpenDoorToo() {
        TestGameFile.change(file, "UPDATE derived_links SET to_path = 'QuestDefinition/Story_Reed_3_Open.json' "
                + "WHERE path = 'QuestDefinition/Story_Reed_3.json' AND place = '$.choices[1].steps[0].next'");
    }

    /** Two tasks, one for those who have the mark and one for the others. */
    private void askForTheMark(String mark) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_remove(json_set(value, '$.choices[0].steps[1].picks', json(?), "
                + "'$.choices[0].steps[2].picks', json(?), '$.choices[0].steps[2].weight', 1), '$.choices[0].steps[0]') "
                + "WHERE field = 'questFlow' AND key = 'Story_Reed_3_Open'", marked(mark, true), marked(mark, false));
    }

    private static String marked(String mark, boolean isMarked) {
        return """
                {"plain": "", "conditions": [{"type": "mark", "plain": "your empire was marked earlier with a mark the game does not name",
                "absent": %s, "records": ["%s"]}]}""".formatted(!isMarked, mark);
    }

    /** It is drawn only if no other is possible, and the other one always is. */
    @Test
    void aTaskWithoutWeightNeverComesBesideOneThatNeedsNothing() {
        change("Story_Reed_3_Shut", "\"weight\":100", "\"weight\":0");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Shut")).hasSize(1);
        change("Story_Reed_3_Shut", "\"weight\":1,", "\"weight\":0,");
        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Shut")).hasSize(2);
    }

    /** It has a condition of its own, and still it is not among those that the game draws from. */
    @Test
    void aTaskWithoutWeightComesOtherwise() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.choices[0].steps[0].weight', 0, "
                + "'$.choices[0].steps[0].onlyIf', json(?)) WHERE field = 'questFlow' AND key = 'Story_Reed_3_Shut'", conditions("you have a boat"));

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Shut")).extracting(Task::instead, Task::when).containsExactly(
                tuple(Optional.empty(), List.of("if the Marsh Choir is awake")),
                tuple(Optional.of(Task.Instead.OTHERWISE), List.of("with a boat")));
    }

    /** The file calls a trait a mark, and says who begins with it. Nobody who reads this is played by the computer. */
    @Test
    void whomATaskIsForStandsWithTheTrait() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_set(value, '$.choices[0].steps[1].picks', json(?)) "
                + "WHERE field = 'questFlow' AND key = 'Story_Reed_3_Shut'", """
                {"plain": "", "conditions": [{"type": "playedByAi", "plain": "your empire is not played by the AI", "absent": true, "records": []},
                {"type": "mark", "plain": "your empire has the trait Sweet Talk", "absent": false, "records": ["Trait_Sweet"],
                "factions": ["Faction_Reed", "Faction_Owl"]}]}""");

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Shut").getFirst().when())
                .containsExactly("with the trait Sweet Talk (Reed Folk, Owl Court)");
    }

    @Test
    void aMarkedTerritorySaysWhatItIsLike() {
        change("Story_Reed_3_Open", "Stand at the door", "Claim the marked <a=GameTerritory>Territory</a>");
        change("Story_Reed_3_Open", "\"plain\":\"the tile has a door\"", """
                "plain":"the territory the quest picks can be reached by land from your empire within 5 tiles","absent":false,"records":[]},
                {"type":"territory","plain":"the territory the quest picks is unclaimed and part of it is above the water and it has room for an army
                 and it has a river\"""".replace("\n", ""));

        assertThat(tasks(GameFile.read(file), "Story_Reed_3_Open").getFirst().territory())
                .contains("unclaimed, reachable by land from your empire within 5 tiles, partly above the water, with a river");
    }

    @Test
    void whatOnlyThoseGetWhoHaveItIsASlipAndNoReward() {
        assertThat(outcomes(GameFile.read(file), "Story_Reed_2_Loud")).extracting(Outcome::sort).contains(Outcome.Sort.TRAIT);
        change("Story_Reed_2_Loud", "\"key\":\"Trait_Reed_Flattery\"}]}", """
                "key":"Trait_Reed_Flattery"}],"onlyIf":{"plain":"Only if your empire has the trait Sweet Talk",
                "traits":[{"trait":"Trait_Reed_Flattery","has":true,"factions":[]}]}}""");

        assertThat(outcomes(GameFile.read(file), "Story_Reed_2_Loud")).extracting(Outcome::sort).doesNotContain(Outcome.Sort.TRAIT);
        assertThat(tasks(GameFile.read(file), "Story_Reed_2_Loud")).extracting(Task::slip).containsOnlyOnce(true);
    }

    /** Only a loss, although the Notable is a gift. */
    @Test
    void aNotableWhoOnlyTakesIsNoGain() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE field = 'tooltipLines' AND path LIKE '%Council_Candle%'",
                "[{\"kind\": \"propertyEffect\", \"key\": \"Eats\", \"state\": \"rendered\", \"text\": \"+50% Soup consumption\"}]");

        assertThat(outcomes(GameFile.read(file), "Story_Reed_3").filter(outcome -> outcome.sort() == Outcome.Sort.NOTABLE_JOINS))
                .singleElement().satisfies(outcome -> assertThat(outcome.gain()).contains(false));
    }

    /** The tooltip adds to a "Cost" what the price is less by. */
    @Test
    void whatIsTakenOffACostIsNoLoss() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE field = 'tooltipLines' AND path LIKE '%Council_Candle%'", """
                [{"kind": "propertyEffect", "key": "SoupBonus", "state": "rendered", "text": "+0.5 Soup Cost"},
                 {"kind": "propertyEffect", "key": "SoupPrice", "state": "rendered", "text": "+(1.5 - Soup Cost) Copper for a Soup"},
                 {"kind": "propertyEffect", "key": "Bread", "state": "rendered", "text": "+2 Bread Cost"}]""");

        assertThat(outcomes(GameFile.read(file), "Story_Reed_3").filter(outcome -> outcome.sort() == Outcome.Sort.NOTABLE_JOINS)).singleElement()
                .satisfies(outcome -> {
                    assertThat(outcome.does()).extracting(EffectLine::rightWords)
                            .containsExactly("-0.5 Soup Cost", "+(1.5 - Soup Cost) Copper for a Soup", "+2 Bread Cost");
                    assertThat(outcome.mixed()).isTrue();
                });
    }

    /** The effect takes "the Notable the quest picks", and only the pick says who that is. */
    @Test
    void whoLosesANotableIsToldWhatGoesWithHim() {
        change("Story_Reed_2_Loud", "\"SimulationEventEffect_ApplyStatus\",\"records\":[{\"field\":\"StatusDefinition\",\"key\":\"Status_Sulk\"}],"
                + "\"on\":{\"plain\":\"the Hero",
                "\"SimulationEventEffect_DestroyCourtesanPermanently\",\"records\":[],\"on\":{\"plain\":\"the Notable");
        change("Story_Reed_2_Loud", "\"the Hero the quest picks is Old Pike\",\"records\":[\"Hero_Pike\"]",
                "\"the Notable the quest picks is Aunt Candle\",\"records\":[\"Notable_Candle\"]");

        GameData data = GameFile.read(file);
        List<EffectLine> whatSheGives = outcomes(data, "Story_Reed_3").filter(outcome -> outcome.sort() == Outcome.Sort.NOTABLE_JOINS)
                .findFirst().orElseThrow().does();

        assertThat(whatSheGives).isNotEmpty();
        assertThat(outcomes(data, "Story_Reed_2_Loud").filter(outcome -> outcome.sort() == Outcome.Sort.NOTABLE_LOST))
                .singleElement().satisfies(outcome -> assertThat(outcome.does()).isEqualTo(whatSheGives));
    }

    /** The tooltip of the trait only praises. */
    @Test
    void whatATraitTakesFromAHeroForGoodIsALossToo() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE key = 'Event_Storm'",
                "\"SimulationEventEffect_LootEquipment\"", "\"SimulationEventEffect_ApplyLoneWolfOnHero\"");
        TestGameFile.change(file, "UPDATE derived_links SET to_path = ? WHERE path LIKE '%/Event_Storm.json' AND place = ?",
                "HeroTrait_Definition/HeroTrait_Drowsy.json", "$.answers[0].effects[0].records[0].key");

        Event.Choice answer = GameFile.read(file).quests().events().stream().filter(event -> event.ref().key().equals("Event_Storm"))
                .findFirst().orElseThrow().answers().getFirst();

        assertThat(answer.costs()).isTrue();
        assertThat(answer.gives().shown()).singleElement().satisfies(outcome -> {
            assertThat(outcome.mixed()).isTrue();
            assertThat(outcome.does()).extracting(EffectLine::words)
                    .containsExactly("+1 Warmth", "This Hero is Drowsy and cannot have a Pillow.");
        });
    }

    /** "Songs at most Echo" keeps one number of the game below another, and "at most 3" is a rule for the player. A whole sum is no sentence. */
    @Test
    void aRuleBetweenTwoNumbersOfTheGameIsNoLine() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE field = 'tooltipLines' AND path LIKE '%Council_Candle%'", """
                [{"kind": "propertyEffect", "key": "Songs", "state": "rule", "text": "Songs at most Echo"},
                 {"kind": "propertyEffect", "key": "Naps", "state": "rule", "text": "Naps at most 3"},
                 {"kind": "propertyEffect", "key": "Hums", "state": "rule", "words": "+(((-0.5) × (the larger of 0 and Naps)) × 100)% Hums"}]""");

        assertThat(outcomes(GameFile.read(file), "Story_Reed_3").filter(outcome -> outcome.sort() == Outcome.Sort.NOTABLE_JOINS))
                .singleElement().satisfies(outcome -> assertThat(outcome.does()).extracting(EffectLine::words).containsExactly("Naps at most 3"));
    }
}
