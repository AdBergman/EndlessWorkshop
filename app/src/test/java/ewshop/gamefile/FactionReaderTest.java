package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.faction.ForOthers;
import ewshop.domain.faction.Forms;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.MinorFaction.Price;
import ewshop.domain.faction.MinorFaction.Way;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** What happens with factions that cannot be read, and with a file that says something in a new way. */
class FactionReaderTest {
    private final Path file = TestGameFile.create();

    /** A page without its introduction would look finished. */
    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"/Quote", "/Lore"})
    void aFactionWithoutOneOfItsTextsIsLeftOut(String place) {
        TestGameFile.change(file, "UPDATE texts SET unfinished = 1 WHERE text_key = ?", "%FactionUIMapper/Faction_Lantern.json" + place);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Faction_Lantern", "has no text at " + place));
        assertThat(game.majorFactions()).extracting(faction -> faction.ref().name()).containsExactly("Owl Court", "Reed Folk");
        assertThat(game.minorFactions()).hasSize(2);
    }

    @ParameterizedTest(name = "{3}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "Act_Signal   | factionAction | `\"value\": 60`                 | has a price without an amount",
            "Act_Wave     | factionAction | `\"influence\": null`           | influence",
            "Act_Wave     | factionAction | `\"cooldown\": null`            | cooldown",
            "Gauge_Oil    | gives         | `\"step\": 2`                   | has a step without a number",
            "Act_Hush     | factionAction | `\"resource\": \"Science\"`     | resource",
            "State_Quiet  | powerEffects  | `\"action\": \"Act_Hush\"`     | does something for every action"})
    void aPartThatCannotBeReadIsLeftOutAndNotTheWholeFaction(String key, String field, String old, String reported) {
        change(key, field, old, "\"other\": \"x\"");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(key, reported));
        assertThat(game.majorFactions()).hasSize(3);
    }

    /** One record with two of something, or without a link, takes neither the start down nor the other factions. */
    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', value = {
            "INSERT INTO edges (from_path, json_pointer, to_key) VALUES ('MinorFactionDefinition/Minor_Marsh.json', "
                    + "'/MinorEmpireDescriptors/2/x', 'Tag_MinorFaction_Affinity_Hostile') | Minor_Marsh",
            "DELETE FROM derived_links WHERE place = '$.from[1].closedBy[0]' | Population_Owls",
            "DELETE FROM derived_links WHERE field = 'factionAction' AND path LIKE '%Act_Hush%' | Act_Hush",
            "UPDATE derived_fields SET value = json_set(value, '$.chapter', NULL) "
                    + "WHERE field = 'questFlow' AND key = 'Story_Reed_2_Loud' | Story_Reed_2_Loud",
            "UPDATE derived_fields SET value = '[{}]' WHERE field = 'basePrices' AND key = 'Tag_Reed' | Tag_Reed",
            "DELETE FROM texts WHERE text_key = '%FactionTrait/Trait_Owl_Stare.json title' | Trait_Owl_Stare"})
    void aDamagedRecordTakesOnlyItselfAway(String sql, String reported) {
        TestGameFile.change(file, sql);

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
        assertThat(game.majorFactions()).hasSize(3);
    }

    /** As soon as one faction can do it, its price is worth knowing. */
    @Test
    void anActionThatIsNoLongerForbiddenToAllComesBack() {
        TestGameFile.change(file, "DELETE FROM edges WHERE to_path = 'FactionTrait/Trait_No_Guests.json' AND from_key = 'Faction_Reed'");

        GameData game = GameFile.read(file);

        assertThat(game.minorFactions().getFirst().joining().prices()).extracting(Price::way)
                .containsExactly(Way.ASSIMILATION, Way.COHABITATION, Way.BRIBE);
    }

    /** Its name stays: a player sees it in the game, and the page can say that what it does is not known. */
    @Test
    void aTraitThatSaysNothingIsReported() {
        TestGameFile.change(file, "DELETE FROM texts WHERE text_key = '%FactionTrait/Trait_Owl_Stare.json description'");
        TestGameFile.change(file, "DELETE FROM edges WHERE to_path = 'Descriptor/Effect_Glare.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Trait_Owl_Stare", "does not say what it does");
        assertThat(major(game, "Faction_Owl").traits()).extracting(trait -> trait.ref().name()).contains("Stare");
    }

    @Test
    void aSecondLeaderDoesNotStopTheStart() {
        TestGameFile.change(file, "INSERT INTO edges (from_path, json_pointer, to_path) SELECT from_path, '/LeaderDefinition/more', "
                + "'LeaderDefinition/Leader_Owl.json' FROM edges WHERE json_pointer LIKE '/LeaderDefinition/%'");

        assertThat(GameFile.read(file).majorFactions()).hasSize(3);
    }

    @Test
    void aStatusThatDoesNotEndHasNoTurns() {
        change("State_Quiet", "powerEffects", "\"turns\": 4", "\"turns\": null");

        assertThat(major(GameFile.read(file), "Faction_Reed").stances().getFirst().forms().getFirst().actions().getFirst().then())
                .singleElement().matches(sulking -> sulking.turns().isEmpty());
    }

    @Test
    void anActionThatCostsAResourceIsLeftOutUntilTheSiteCanSayIt() {
        change("Act_Signal", "factionAction", "\"resources\": []", "\"resources\": [{\"resource\": \"Resource_Oil\"}]");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Act_Signal", "costs a resource"));
        assertThat(major(game, "Faction_Lantern").actions()).isEmpty();
    }

    @Test
    void anOpinionWithoutAWordOfTheGameIsNotInvented() {
        change("Act_Hush", "factionAction", "Encouraged", "Adored");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("State_Quiet", "does not know the word", "Adored"));
        assertThat(major(game, "Faction_Reed").stances()).extracting(stance -> stance.name()).containsExactly("Loud");
    }

    @Test
    void aStanceThatNoQuestLeadsToIsLeftOut() {
        TestGameFile.change(file, "DELETE FROM derived_links WHERE to_path LIKE '%State_Quiet_2.json' AND field = 'questFlow'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("State_Quiet_2", "no quest leads to"));
        assertThat(major(game, "Faction_Reed").stances()).allMatch(stance -> stance.forms().size() == 1);
    }

    @Test
    void aTechnologyThatIsClosedToOneFactionIsCountedToo() {
        change("Tech_Rope", "factionGate", "\"Faction_Reed\": true", "\"Faction_Reed\": false");

        GameData game = GameFile.read(file);

        assertThat(major(game, "Faction_Reed").cannotHave().technologies()).extracting(Ref::name).containsExactly("Rope");
        assertThat(major(game, "Faction_Reed").cannotHave().count()).isEqualTo(2);
        assertThat(major(game, "Faction_Owl").cannotHave().count()).isZero();
    }

    @Test
    void twoTraitsForAnAllyThatDoDifferentThingsStayTwo() {
        change("Trait_Choir_2", "tooltipLines", "+4 Songs", "+5 Songs");

        GameData game = GameFile.read(file);

        assertThat(minor(game).alliance()).hasSize(2).allSatisfy(alliance -> assertThat(alliance.traits()).hasSize(1));
    }

    @Test
    void theSameEffectUnderTwoNamesKeepsBothNames() {
        TestGameFile.change(file, "UPDATE texts SET text = 'Matins' WHERE text_key = '%ProtectorateTrait/Trait_Choir_2.json title'");

        GameData game = GameFile.read(file);

        assertThat(minor(game).alliance()).singleElement()
                .satisfies(alliance -> assertThat(alliance.traits()).extracting(Ref::name).containsExactly("Evensong", "Matins"));
    }

    /** Half of what it says about its people, its price or its gift would read as "with everybody", "for nothing" or "nothing". */
    @ParameterizedTest(name = "{1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "SET value = replace(value, 'bribe', 'flatter') WHERE key = 'Minor_Marsh'                | does not know the word flatter",
            "SET value = json_remove(value, '$.prices[2].words') WHERE key = 'Minor_Marsh'           | has a price without an amount",
            "SET value = json_remove(value, '$.from[1].factions') WHERE key = 'Population_Owls'      | does not say for whom $.from[1] is",
            "SET field = 'gone' WHERE field = 'sources' AND key = 'Population_Owls'                  | does not say how to get it",
            "SET value = json_set(value, '$.traits', json('[]')) WHERE key = 'Minor_Marsh'           | does not say what it gives to an ally"})
    void aMinorFactionThatCannotBeToldCompletelyIsLeftOut(String change, String reported) {
        TestGameFile.change(file, "UPDATE derived_fields " + change.replace('`', '"') + " AND json_valid(value) AND field <> 'recordKind'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("Minor_Marsh"));
        assertThat(game.minorFactions()).extracting(faction -> faction.ref().name()).containsExactly("Bog Drummers");
        assertThat(game.majorFactions()).hasSize(3);
    }

    /** These are parts of the records themselves, not fields that Atelier wrote. */
    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "/LeaderDefinition/%                     | names something without a name",
            "/ChildAlternateFactionReference/%       | version of a faction",
            "/TraitReferences/%                      | trait that a faction shows",
            "/FactionCharacteristics/%               | has no cards",
            "/Descriptors/%                          | effect of a stance",
            "/CostModifiers/%                        | price that a stance changes",
            "/LocalizationLines/%                    | status that a trait names",
            "/SerializableGaugePropertyOverride      | word for what a gauge counts",
            "/SerializableNotificationLoss%          | message that a step of a gauge is lost",
            "/serializationData/%                    | effect of the affinity of a faction",
            "/MinorEmpireDescriptors/%               | is not either peaceful or hostile",
            "/Descriptors/%                          | Food that a population eats",
            "/DescriptorReferences/%                 | skill that makes a bribe cheaper",
            "/Localization                           | word for the villages that a Protectorate counts",
            "/PartnerEffect/%                        | has no Elder"})
    void aRenamedPartOfAllRecordsIsReported(String pointer, String reported) {
        TestGameFile.change(file, "UPDATE edges SET json_pointer = '/Renamed' WHERE json_pointer LIKE ?", pointer);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    /** Without the ways between them, all quests of a chapter would look as if only one of them came. */
    @Test
    void whenNoQuestLeadsToAnotherOneThatIsReported() {
        TestGameFile.change(file, "UPDATE derived_links SET place = '$.renamed' || rowid WHERE field = 'questFlow' AND place LIKE '%.next'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("follows another one in the same chapter"));
    }

    /** A gauge is known by the kind of record it is. */
    @Test
    void gaugesUnderANewNameAreReported() {
        TestGameFile.change(file, "UPDATE edges SET to_path = replace(to_path, 'EmpireFactionGauge', 'Meter')");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("gauge of a faction"));
    }

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "traitWindows      | `\"empire\"`                  | trait that a faction shows",
            "gives             | AddUnitsToStartingArmy         | unit that a faction begins with",
            "gives             | `\"step\"`                     | step of a population",
            "gives             | `\"threshold\"`                | at",
            "factionAction     | `\"project\"`                  | faction action that is a project",
            "factionAction     | `\"factionStates\"`            | factionStates",
            "powerEffects      | `\"councilEventChance\"`       | councilEventChance",
            "basePrices        | `\"givenBy\"`                  | price that only one faction pays",
            "basePrices        | `\"changedBy\"`                | change of a price that only one faction pays",
            "basePrices        | `\"value\"`                    | change of a price that only one faction pays",
            "sources           | `\"kind\": \"action\"`         | population that an action or a District makes",
            "sources           | `\"closedBy\"`                 | trait that keeps a minor faction out",
            "questFlow         | `\"line\"`                     | has a story without a line of quests",
            "questFlow         | `\"scenario\"`                 | tutorial or another scenario",
            "questFlow         | `\"minorFaction\"`             | quest of a minor faction",
            "questStartReasons | `\"onlyAfterFailure\"`         | quest that only comes after a failure",
            "questStarts       | `\"offered\"`                  | turn on which a story begins",
            "questFlow         | `\"buttons\"`                  | answer that leads to a stance",
            "questFlow         | `\"never\"`                    | way to a stance that can never come",
            "powerEffects      | `\"turns\"`                    | status that ends after some turns",
            "powerEffects      | `\"on\"`                       | on",
            "costModifier      | `\"names\"`                    | price that a stance changes",
            "costModifier      | `\"operation\"`                | operation",
            "costModifier      | EmpireProject                  | price that a stance changes",
            "basePrices        | `\"numbers\"`                  | price that rises, with its numbers",
            "basePrices        | `\"perFurther\"`               | price that rises, with its numbers",
            "ruleForm          | `\"word\"`                     | action with a price that rises",
            "gives             | `\"shown\"`                    | gift that the game hides",
            "gives             | UnlockProtectorateSlots        | way to get a Protectorate Slot",
            "gives             | `\"value\"`                    | Protectorate Slots",
            "gives             | DiplomaticAbilities            | faction that can force a treaty",
            "basePrices        | `\"price\"`                    | price for forcing a treaty",
            "costModifier      | `\"kind\"`                     | change of the price for a bribe",
            "costModifier      | BribeVillage                   | change of the price for a bribe",
            "costModifier      | Assimilation                   | change of the price for an assimilation",
            "costModifier      | `\"value\"`                    | change of a price",
            "costModifier      | RebuildVillage                 | change of the price for rebuilding a village",
            "targetText        | `\"text\"`                     | Deed_First.json, targetText",
            "productionCost    | `\"words\"`                    | price for rebuilding a village",
            "ruleForm          | `\"inputs\"`                   | inputs",
            "gives             | `\"ActionType\"`               | action that a trait forbids",
            "gives             | `\"CannotBribe\"`              | faction with the trait CannotBribe",
            "gives             | `\"CannotParley\"`             | faction with the trait CannotParley"})
    void aRenamedPartOfAFieldIsReported(String field, String part, String reported) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE field = ?", part, renamed(part), field);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    private static String renamed(String part) {
        return part.startsWith("\"") ? "\"renamed" + part.substring(1) : part + "Renamed";
    }

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', value = {
            "gives             | .records[%       | step of a gauge that opens something",
            "gives             | .formula         | step that needs fewer of a people for some factions",
            "factionAction     | .factionState    | stance of a faction",
            "powerEffects      | .action          | answer of the clergy to an action",
            "powerEffects      | .status          | names something without a page",
            "basePrices        | .givenBy[%       | price that only one faction pays",
            "questStarts       | $.quest          | has a story without a line of quests",
            "minorFactionTerms | .key             | price of a minor faction in numbers",
            "sources           | .key             | population of a minor faction"})
    void aRenamedPlaceOfALinkIsReported(String field, String place, String reported) {
        TestGameFile.change(file, "UPDATE derived_links SET place = 'renamed' || place WHERE field = ? AND place LIKE '%' || ?", field, place);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    /** Here the number is raised, and the site knows only of lowered ones. */
    @Test
    void aStepWithARuleOfAnotherFormIsReportedAndKeepsItsWords() {
        TestGameFile.change(file, "UPDATE records SET json = json_set(json, '$.RpnOperationStack[2]', 0) WHERE path LIKE '%/Few_6.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("does not understand how many of a people a step needs: 6 - shyness"));
    }

    /** The Reed Folk have a Rope of their own. Another one belongs to both others, and a third only to the Owl Court. */
    @Test
    void aTechnologyWithTheNameOfAnotherSaysWhatMostOthersHave() {
        rename("Tech_Rope", "Lamp", "{\"Faction_Lantern\": false, \"Faction_Owl\": false, \"Faction_Reed\": true}");
        rename("Tech_Lens", "Lamp", "{\"Faction_Lantern\": true, \"Faction_Owl\": true, \"Faction_Reed\": false}");
        rename("Tech_Mirror", "Lamp", "{\"Faction_Lantern\": false, \"Faction_Owl\": true, \"Faction_Reed\": false}");

        assertThat(major(GameFile.read(file), "Faction_Reed").technologies()).filteredOn(own -> own.ref().name().equals("Lamp")).singleElement()
                .satisfies(rope -> assertThat(rope.forOthers()).contains(new ForOthers(2, Optional.of(2), false)));
    }

    /** The first Era in which one of them can have it says where it stands. The Mirror is for one faction only, but nothing else has its name. */
    @Test
    void allFormsOfATechnologyStandTogetherWithWhoHasThem() {
        rename("Tech_Rope", "Lamp", "{\"Faction_Lantern\": false, \"Faction_Owl\": false, \"Faction_Reed\": true}");
        rename("Tech_Lens", "Lamp", "{\"Faction_Lantern\": true, \"Faction_Owl\": true, \"Faction_Reed\": false}");
        GameData game = GameFile.read(file);

        assertThat(Forms.of(game.technologies(), game.cities(), game.things()).technologies())
                .extracting(form -> form.row().ref().name(), form -> form.row().era(), form -> form.factions().stream().map(Ref::name).toList())
                .containsExactly(tuple("Lamp", Optional.of(1), List.of("Reed Folk")), tuple("Lamp", Optional.of(2), List.of("Lantern Guild", "Owl Court")));
    }

    /** It opens the Soup Kitchen too, which is closed to the Reed Folk. */
    @Test
    void whatATechnologyOpensWithoutAPageIsNamed() {
        rename("Tech_Rope", "Rope", "{\"Faction_Lantern\": false, \"Faction_Owl\": false, \"Faction_Reed\": true}");

        assertThat(major(GameFile.read(file), "Faction_Reed").technologies()).filteredOn(own -> own.ref().name().equals("Rope")).singleElement()
                .satisfies(rope -> assertThat(rope.opensToo()).containsExactly("Wax Works"));
    }

    private void rename(String key, String name, String factions) {
        TestGameFile.change(file, "UPDATE texts SET text = ? WHERE text_key = (SELECT value ->> '$.title' FROM derived_fields "
                + "WHERE field = 'displayText' AND key = ?)", name, key);
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_object('factions', json(?)) WHERE field = 'factionGate' AND key = ?",
                factions, key);
    }

    @Test
    void theSameTechnologyInAnotherEraIsTheSame() {
        rename("Tech_Lens", "Lamp", "{\"Faction_Lantern\": false, \"Faction_Owl\": true, \"Faction_Reed\": false}");
        rename("Tech_Mirror", "Lamp", "{\"Faction_Lantern\": true, \"Faction_Owl\": false, \"Faction_Reed\": false}");
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field IN ('gives', 'tooltipLines') AND key IN ('Tech_Lens', 'Tech_Mirror')");
        TestGameFile.change(file, "DELETE FROM edges WHERE from_key IN ('Tech_Lens', 'Tech_Mirror')");

        assertThat(major(GameFile.read(file), "Faction_Owl").technologies()).singleElement()
                .satisfies(lamp -> assertThat(lamp.forOthers()).contains(new ForOthers(1, Optional.of(3), true)));
    }

    /** Where the number is right, the lines of a trait stay as they are. */
    @Test
    void aTraitWithTheRightAmountIsNotCorrected() {
        change("Trait_Reed_Feet", "tooltipLines", "15 Moss", "10 Moss");

        assertThat(major(GameFile.read(file), "Faction_Reed").traits()).flatExtracting(trait -> trait.effects())
                .filteredOn(line -> line.words().contains("Moss per")).singleElement().matches(line -> line.really().isEmpty());
    }

    @Test
    void aConsequenceThatReachesSomebodyElseIsNotToldAsOneForAll() {
        change("State_Quiet", "powerEffects", "\"settlements\"", "\"target\"");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).anySatisfy(what -> assertThat(what).contains("State_Quiet", "does not know the word target"));
    }

    /** The page can still print the number. */
    @Test
    void aGaugeWithoutAWordForWhatItCountsStays() {
        TestGameFile.change(file, "UPDATE texts SET unfinished = 1 WHERE text_key = '%Jars'");

        assertThat(major(GameFile.read(file), "Faction_Lantern").gauges()).singleElement().matches(gauge -> gauge.unit() == null);
    }

    @Test
    void theTextOfAStepCanHaveTheWordForWhatAGaugeCounts() {
        TestGameFile.change(file, "UPDATE texts SET unfinished = 1 WHERE text_key = '%Jars'");
        TestGameFile.change(file, "INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES"
                + " ('EmpireFactionGaugeDefinition/Gauge_Oil.json', '/serializationData/SerializationNodes/3/Data',"
                + " 'EmpireFactionGaugeUIMapper/Oil_1.json', NULL),"
                + " ('EmpireFactionGaugeUIMapper/Oil_1.json', '/Description', NULL, '%Oil 1')");
        TestGameFile.change(file, "INSERT INTO texts (text_key, text) VALUES ('%Oil 1', 'Reach {0} Barrels before the night is over.')");

        assertThat(major(GameFile.read(file), "Faction_Lantern").gauges()).extracting(MajorFaction.Gauge::unit).containsExactly("Barrels");
    }

    private void change(String key, String field, String old, String changed) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, ?, ?) WHERE key = ? AND field = ?", old, changed, key, field);
    }

    private static MajorFaction major(GameData game, String key) {
        return game.majorFactions().stream().filter(faction -> faction.ref().key().equals(key)).findFirst().orElseThrow();
    }

    @Test
    void aRenamedPlaceOfTheRewardsOfAQuestIsReported() {
        TestGameFile.change(file, "UPDATE derived_links SET place = replace(place, '.rewards[', '.gifts[') WHERE field = 'questFlow'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("reward of a quest"));
    }

    /** Without the mark of its trait, the Owl Court would read as one more faction that begins with a seat. */
    @Test
    void aMarkThatNoTraitSetsAnyMoreIsReported() {
        TestGameFile.change(file, "DELETE FROM edges WHERE to_path = 'Descriptor/Mark_Welcome.json' AND from_category = 'FactionTrait'");

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains("begins without a Protectorate Slot"));
    }

    /** Then the second number counts: what its people cost in Copper. */
    @Test
    void whereNobodyEatsAPopulationCostsCopper() {
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) SELECT 'FactionAffinity/Affinity_Lantern.json', field, value "
                + "FROM derived_fields WHERE field = 'gives' AND path = 'FactionAffinity/Affinity_Owl.json'");

        assertThat(major(GameFile.read(file), "Faction_Lantern").populations().getFirst().eats())
                .satisfies(eats -> assertThat(eats.amount() + " " + eats.of().name()).isEqualTo("5 Copper"));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "UPDATE records SET json = replace(json, 'PopulationCadaverConversionRate', 'Renamed') | turn into something else",
            "UPDATE records SET json = replace(json, 'Tag_Population_Native', 'Renamed')            | the people of others eat nothing",
            "UPDATE records SET json = replace(json, 'MinorFactionRelation', 'Renamed')            | villages that a Protectorate counts",
            "UPDATE texts SET text = replace(text, '<a=', '<b=')                                    | word about a bribe that costs nothing",
            "UPDATE derived_links SET field = 'renamed' WHERE to_path LIKE 'ElderCourtesan%'        | trait of a Protectorate that brings the Elder"})
    void whatTheSiteSaysOnceForAllMinorFactionsIsReportedWhenItIsGone(String change, String reported) {
        TestGameFile.change(file, change);

        assertThat(GameFile.read(file).leftOut()).anySatisfy(what -> assertThat(what).contains(reported));
    }

    /** The page of a minor faction says one number, and that who has no Food pays the same in Copper. */
    @Test
    void whenThePeopleOfOthersCostAnotherNumberOfCopperThatIsReported() {
        TestGameFile.change(file, "UPDATE records SET json = json_set(json, '$.Effects[0].PropertyEffects[1].ConstantStack[0].RawValue', 9000) "
                + "WHERE path = 'Descriptor/Effect_Supper.json'");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("Population_Owls", "another number of Dust");
    }

    /** The site knows what it means that a trait adds a number. At anything else the words of the game stay, and the log says so. */
    @Test
    void aTraitThatLowersAStepInAnotherWayIsNotGuessed() {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, 'Operation\": 0', 'Operation\": 4') WHERE path = 'Descriptor/Effect_Bold.json'");

        GameData game = GameFile.read(file);

        assertThat(major(game, "Faction_Lantern").populations().getFirst().collection().getFirst().at()).isEqualTo("3 - shyness");
        assertThat(minor(game).populations().getFirst().collection().getLast()).satisfies(step -> {
            assertThat(step.at()).isEqualTo("6");
            assertThat(step.exceptions()).singleElement().matches(other -> other.at().equals("6 - shyness"));
        });
        assertThat(game.leftOut()).hasSize(2).allSatisfy(what -> assertThat(what).contains("does not understand", "- shyness"));
    }

    /** "Not known", and not "nothing". */
    @Test
    void aFoodThatIsNoWholeNumberIsNotKnown() {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, '4000', '4500') WHERE path = 'Descriptor/Effect_Appetite.json'");

        GameData game = GameFile.read(file);

        assertThat(major(game, "Faction_Lantern").populations().getFirst().eats()).isNull();
        assertThat(game.leftOut()).isEmpty();
    }

    private static MinorFaction minor(GameData game) {
        return game.minorFactions().getFirst();
    }
}
