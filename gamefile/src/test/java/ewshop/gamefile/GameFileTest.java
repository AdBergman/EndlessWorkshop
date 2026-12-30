package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ewshop.domain.GameData;
import ewshop.domain.Unit;
import ewshop.testing.TestGameFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class GameFileTest {
    private final Path file = TestGameFile.create();
    @TempDir Path folder;

    @Test
    void aMissingFileStopsTheStartAndIsNotCreated() {
        Path missing = folder.resolve("game-data.sqlite");

        assertThatThrownBy(() -> GameFile.read(missing)).hasMessageContaining("no game data file at").hasMessageContaining("README");
        assertThat(missing).doesNotExist();
    }

    @Test
    void anotherFileStopsTheStart() throws IOException {
        Path other = Files.writeString(folder.resolve("other.sqlite"), "This is not a database, but it is long enough to look like one.");

        assertThatThrownBy(() -> GameFile.read(other)).hasMessageContaining("not a game data file");
    }

    /** Every page would be empty. */
    @ParameterizedTest
    @ValueSource(strings = {"texts", "tokens", "edges"})
    void aFileWithoutATableStopsTheStart(String table) {
        change("DROP TABLE " + table);

        assertThatThrownBy(() -> GameFile.read(file)).hasMessageContaining("not a game data file");
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(quoteCharacter = '`', value = {
            "combatStats, `[{\"property\": \"HealthPoints\", \"value\": 9}]`",
            "attackRange, `{\"hexes\": 6}`",
            "unitEraCosts, `{\"prices\": [{\"fromEra\": 3, \"price\": 180.5}]}`"
    })
    void aRecordWithABadNumberIsLeftOutAndNeverGetsAnother(String field, String value) {
        change("UPDATE derived_fields SET value = ? WHERE key = 'Unit_Heron' AND field = ?", value, field);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Unit_Heron", field.equals("combatStats") ? "DamageMin" : field);
        assertThat(unitsOf(game)).containsExactly("Beacon", "Drifter", "Lighthouse", "Spark");
    }

    @Test
    void aThingWithTwoOwnersIsLeftOut() {
        change("INSERT INTO derived_fields (path, field, value) VALUES (?, 'factionGate', ?)",
                "UnitDefinition_Reed/Unit_Heron.json", "{\"factions\": {\"Faction_Lantern\": true, \"Faction_Reed\": false}}");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Unit_Heron", "Faction_Lantern", "Faction_Reed");
        assertThat(unitsOf(game)).doesNotContain("Heron");
        assertThat(game.things().find("Unit_Heron")).isEmpty();
    }

    /** An empty list of factions means all of them. And its quest is one more way to Rope: it does not say who can research it. */
    @Test
    void aTechnologyForNobodyDoesNotBecomeOneForEverybody() {
        change("UPDATE derived_fields SET value = ? WHERE key = 'Tech_Rope' AND field = 'factionGate'",
                "{\"factions\": {\"Faction_Lantern\": false, \"Faction_Reed\": false}}");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Tech_Rope", "who can have it");
        assertThat(game.technologies().technologies()).extracting(technology -> technology.ref().name()).doesNotContain("Rope").hasSize(4);
    }

    @Test
    void aTechnologyWithAPriceThatNobodyKnowsIsShownWithoutOne() {
        change("UPDATE derived_fields SET value = '{\"prices\": null}' WHERE key = 'Tech_Rope' AND field = 'technologyCost'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("does not know the price", "Tech_Rope");
        assertThat(game.technologies().technologies()).filteredOn(technology -> technology.ref().name().equals("Rope")).singleElement()
                .matches(rope -> rope.lowestPrice().isEmpty());
    }

    @Test
    void aTechnologyWithADamagedPriceListIsLeftOut() {
        change("UPDATE derived_fields SET value = '{\"prices\": []}' WHERE key = 'Tech_Rope' AND field = 'technologyCost'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Tech_Rope", "technologyCost");
    }

    /** "7 + 3 × Era" is nothing to reckon with in a game. */
    @Test
    void aGiftOfCopperIsSaidForEachEra() {
        change("INSERT INTO derived_links (path, field, place, to_path) VALUES ('TechnologyDefinition/Tech_Owl.json', 'gives',"
                + " '$[0].effects[0].amount.formula', 'RpnDefinition/Rule_Owl.json')");
        change("INSERT INTO derived_fields (path, field, value) VALUES ('RpnDefinition/Rule_Owl.json', 'ruleForm',"
                + " '{\"inputs\": [], \"steps\": {\"count\": \"EraLevel\", \"from\": 1, \"values\": [10, 1300], \"lastHolds\": false}}')");

        assertThat(GameFile.read(file).technologies().technologies().stream().flatMap(technology -> technology.gives().stream())
                .flatMap(gift -> gift.amountOfDust().stream())).containsExactly("Era 1 to 2: 10 / 1,300");
    }

    @Test
    void withoutTheTechnologiesFromTheStartTheFirstPriceIsShownAndReported() {
        change("UPDATE derived_fields SET value = json_remove(value, '$.from[2]') WHERE key = 'Tech_Rope' AND field = 'sources'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("which technologies a faction begins");
        assertThat(game.technologies().technologies()).filteredOn(technology -> technology.ref().name().equals("Rope")).singleElement()
                .matches(rope -> rope.lowestPrice().equals(Optional.of(12)));
    }

    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', value = {
            "$.factionTraits[0].operator | \"some\" | does not know: some",
            "$.effects                   | \"Fog\"  | Era_Loud",
            "$.era                       | 7      | Era 7"})
    void anEffectOfAnEraThatTheSiteDoesNotUnderstandIsReportedAndNotGivenToEverybody(String place, String value, String reported) {
        change("UPDATE derived_fields SET value = json_set(value, ?, json(?)) WHERE key = 'Era_Loud' AND field = 'eraEffect'", place, value);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains(reported);
        assertThat(bringsOf(game)).containsExactly("Longer Evenings", "Heron");
    }

    @Test
    void anEffectOfAnEraWithoutWordsIsReported() {
        change("UPDATE derived_fields SET value = replace(value, 'UnlockConstructible', 'UnlockMount') WHERE key = 'Era_Heron'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Era_Heron", "no words for", "UnlockMount");
        assertThat(bringsOf(game)).containsExactly("Longer Evenings", "Loud Nights");
    }

    @Test
    void whenNobodyKnowsTheTraitsOfTheFactionsThatIsReported() {
        change("UPDATE edges SET proof = 'candidate' WHERE from_path LIKE 'FactionDefinition/%' AND json_pointer LIKE '%Trait%'");
        change("UPDATE edges SET proof = 'candidate' WHERE from_path LIKE 'FactionDefinition/%' AND json_pointer LIKE '%Affinity%'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("with which traits"));
    }

    private static List<String> bringsOf(GameData game) {
        return game.technologies().eras().stream().flatMap(era -> era.brings().stream()).map(effect -> effect.thing().name()).toList();
    }

    @Test
    void aGiftOfANewKindIsReported() {
        change("UPDATE derived_fields SET value = replace(value, 'LootEquipment', 'LootMount') WHERE key = 'Tech_Mirror' AND field = 'gives'");

        assertThat(GameFile.read(file).leftOut()).isNotEmpty().allSatisfy(what -> assertThat(what).contains("LootMount", "Tech_Mirror"));
    }

    /** Which line belongs to an action is known by its place. If one is missing, all of them could be wrong. */
    @Test
    void anEffectWithTooFewLinesDoesNotStopTheStart() {
        change("UPDATE derived_fields SET value = json_remove(value, '$[0]') WHERE key = 'Effect_Hush_Quiet' AND field = 'tooltipLines'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Effect_Hush_Quiet", "more or fewer lines");
        assertThat(game.majorFactions()).hasSize(3);
    }

    @Test
    void aBrokenAbilityDoesNotStopTheStart() {
        change("UPDATE derived_fields SET value = '{}' WHERE path = 'UnitAbility/Ability_Kindle.json' AND field = 'tooltipLines'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Ability_Kindle", "tooltipLines");
        assertThat(unitsOf(game)).contains("Spark");
    }

    @Test
    void anExtractorWithoutAPriceDoesNotStopTheStart() {
        change("UPDATE derived_fields SET value = '{}' WHERE path = 'ExtractorDefinition/Extractor_Honey.json' AND field = 'productionCost'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Extractor_Honey", "price of an extractor"));
        assertThat(game.cities().resources()).isNotEmpty();
    }

    /** The file can say that for an evolution that is known from the start, although its first form comes from a victory path. */
    @Test
    void anEvolvedUnitIsThereFromTheStartOnlyIfItsFirstFormIs() {
        change("UPDATE derived_fields SET value = json_set(value, '$.era', 0) WHERE key = 'Unit_Beacon' AND field = 'sources'");
        assertThat(fromTheStart()).containsExactly("Beacon", "Spark");

        change("UPDATE derived_fields SET value = json_set(value, '$.era', NULL) WHERE key = 'Unit_Spark' AND field = 'sources'");
        assertThat(fromTheStart()).isEmpty();
    }

    private List<String> fromTheStart() {
        return GameFile.read(file).units().units().stream().filter(Unit::fromTheStart).map(unit -> unit.ref().name()).toList();
    }

    @Test
    void theDamageOfACriticalHitIsNotKnownIfTheGameStopsSayingIt() {
        change("UPDATE texts SET text = 'Is brighter.' WHERE text_key = '%FlashTermDescription'");

        GameData game = GameFile.read(file);

        assertThat(game.units().criticalDamagePercent()).isNull();
        assertThat(game.leftOut()).singleElement().asString().contains("critical hit");
    }

    @Test
    void anIconThatNobodyHasDecidedAboutIsReported() {
        change("UPDATE tokens SET print = 'unknown' WHERE token = 'Flame'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("[Flame]");
    }

    /** What it stands in is not shown, as for an icon that nobody has decided about. The second one is the icon of a yield. */
    @ParameterizedTest
    @ValueSource(strings = {"Flame", "DustColored"})
    void anIconWithoutItsWordDoesNotStopTheStart(String token) {
        change("UPDATE tokens SET word = NULL WHERE token = ?", token);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).filteredOn(what -> what.contains("[" + token + "]")).singleElement().asString().contains("no word");
        assertThat(unitsOf(game)).isNotEmpty();
    }

    /** Every field of the invented file is there because a reader needs it. */
    @ParameterizedTest
    @MethodSource("fields")
    void aRenamedFieldIsReportedAndDoesNotStopTheStart(String field) {
        change("UPDATE derived_fields SET field = 'renamed' WHERE field = ?", field);
        change("UPDATE derived_links SET field = 'renamed' WHERE field = ?", field);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("in the field " + field));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Faction_Owl", "District_Torch", "Story_Reed_1", "Tech_Lens", "Unit_Heron", "Population_Toads", "Dust"})
    void aThingWithoutTextsDoesNotStopTheStart(String key) {
        change("DELETE FROM derived_fields WHERE field = 'displayText' AND key LIKE '%' || ?", key);

        assertThat(GameFile.read(file).units().units()).isNotEmpty();
    }

    /** The festival is only for one faction, and without its name it would look like one for everybody. */
    @Test
    void aCauseOfApprovalForAFactionWithoutTextsIsLeftOut() {
        change("INSERT INTO tokens (token, print, word, forms) VALUES ('PublicOrderColored', 'word', 'Approval', '[\"Approval\"]')");
        change("UPDATE derived_fields SET value = '[{\"kind\": \"propertyEffect\", \"key\": \"Joy\", \"state\": \"rendered\","
                + " \"text\": \"+3 [PublicOrderColored] Approval\"}]' WHERE field = 'tooltipLines'");
        assertThat(GameFile.read(file).approval().gains()).extracting(gain -> gain.by().key()).contains("Council_Oil");
        change("UPDATE derived_fields SET path = replace(path, 'Council_Oil', 'Status_Settlement_MonsoonFestival')");

        GameData game = GameFile.read(file);

        assertThat(game.approval().gains()).isNotEmpty().extracting(gain -> gain.by().key()).doesNotContain("Status_Settlement_MonsoonFestival");
        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Status_Settlement_MonsoonFestival", "no page for Faction_Mukag"));
    }

    /** SQLite answers nothing of a question that meets a word where a list belongs. */
    @Test
    void aWordWhereAListBelongsIsReportedAndDoesNotStopTheStart() {
        change("UPDATE derived_fields SET value = json_set(value, '$[0].effects', 'in words') WHERE field = 'gives' AND key = 'Improvement_Perch'");

        GameData game = GameFile.read(file);

        assertThat(game.units().units()).isNotEmpty();
        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("nothing to read for", "malformed JSON"));
    }

    /** SQLite would read the word as 0, and 2.5 as 2. */
    @ParameterizedTest
    @ValueSource(strings = {"\"in words\"", "2.5"})
    void aRowWithoutAWholeNumberIsLeftOut(String wrong) {
        change("UPDATE derived_fields SET value = json_set(value, '$.from', json(?)) WHERE key = 'Low' AND field = 'valueRange'", wrong);

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("steps of Approval", "starts is no whole number: ");
    }

    /** The next balance patch may bring one. */
    @Test
    void aHalfWhereAPageSaysWholeNumbersIsLeftOut() {
        change("UPDATE records SET json = json_replace(json, '$.Effects[0].PropertyEffects[0].ConstantStack[0].RawValue', 35500)"
                + " WHERE path = 'EmpireTypeDescriptors/Tag_Empire_Major.json'");

        GameData game = GameFile.read(file);

        assertThat(game.approval().start()).isNull();
        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("35.5"));
    }

    @Test
    void ofTwoThingsWithTheSameKeyTheSecondIsLeftOut() {
        change("INSERT INTO derived_fields (path, field, value) SELECT 'Other' || path, field, value FROM derived_fields WHERE key = 'Tech_Owl'");

        GameData game = GameFile.read(file);

        assertThat(game.technologies().technologies()).filteredOn(technology -> technology.ref().key().equals("Tech_Owl")).hasSize(1);
        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Tech_Owl", "the key of another page"));
    }

    @Test
    void withoutItsVersionTheFileIsStillShown() {
        change("DELETE FROM manifest");

        GameData game = GameFile.read(file);

        assertThat(game.version().game()).isEqualTo("not known");
        assertThat(game.leftOut()).hasSize(2);
    }

    /** Thousands of conditions and lines are read by the words that Atelier has for them. */
    @ParameterizedTest
    @ValueSource(strings = {"with a mark the game does not name", "a trait the game does not name", "is done already", "which nothing in the game gives",
            "the event picked", "you have less than 120 cities", "the owner is your empire", "the territory of the natural wonder the quest picks",
            "the quest picks is", "Loses"})
    void aSentenceInOtherWordsIsReported(String sentence) {
        change("UPDATE derived_fields SET value = replace(value, ?, 'in other words')", sentence);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(sentence, "other words"));
    }

    /** SQLite stops a whole query at such a value. One record of each field is broken here, all in one file. */
    @Test
    void aValueThatIsNoJsonTakesOnlyItsRecordAway() {
        change("UPDATE derived_fields SET value = '{\"half\": ' WHERE rowid IN (SELECT max(rowid) FROM derived_fields GROUP BY field)");
        List<String> broken = database(file).sql("SELECT DISTINCT path FROM derived_fields WHERE NOT json_valid(value)")
                .query(String.class).list();

        GameData game = GameFile.read(file);

        assertThat(broken).hasSizeGreaterThan(20).allSatisfy(path ->
                assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).startsWith(path).contains("is no JSON")));
        assertThat(unitsOf(game)).contains("Spark");
    }

    static List<String> fields() {
        return database(TestGameFile.create()).sql("SELECT field FROM derived_fields UNION SELECT field FROM derived_links").query(String.class).list();
    }

    private void change(String sql, Object... values) {
        database(file).sql(sql).params(values).update();
    }

    private static JdbcClient database(Path file) {
        return JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + file));
    }

    private static List<String> unitsOf(GameData game) {
        return game.units().units().stream().map(unit -> unit.ref().name()).toList();
    }

    @Test
    void readingLeavesTheFileAsItWas() throws IOException {
        byte[] before = Files.readAllBytes(file);

        GameFile.read(file);

        assertThat(Files.readAllBytes(file)).isEqualTo(before);
        assertThat(file.resolveSibling(file.getFileName() + "-journal")).doesNotExist();
    }
}
