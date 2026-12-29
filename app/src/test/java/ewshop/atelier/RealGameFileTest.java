package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;
import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.core.Active;
import ewshop.core.Approval;
import ewshop.core.Approval.Vocation;
import ewshop.core.Building;
import ewshop.core.Completeness;
import ewshop.core.District;
import ewshop.core.EffectLine;
import ewshop.core.Equipment;
import ewshop.core.Fight.ClassBonus;
import ewshop.core.Fight.GearBonus;
import ewshop.core.GameData;
import ewshop.core.Heroes;
import ewshop.core.Heroes.CouncilorEffect;
import ewshop.core.Item;
import ewshop.core.Kind;
import ewshop.core.OldQuests;
import ewshop.core.quest.Outcome.Sort;
import ewshop.core.quest.Quest;
import ewshop.core.OldTechnologies;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Resource;
import ewshop.core.Technology;
import ewshop.core.Thing;
import ewshop.core.Treaty;
import ewshop.core.Unit;
import ewshop.core.Yield;
import ewshop.core.codex.Codex;
import ewshop.core.codex.CouncilPeople;
import ewshop.core.codex.Does;
import ewshop.core.codex.EffectRow;
import ewshop.core.codex.Entry;
import ewshop.core.codex.Entry.Origin;
import ewshop.core.codex.Relation.Reach;
import ewshop.core.codex.Owner;
import ewshop.core.faction.BuildingRow;
import ewshop.core.faction.FactionAction;
import ewshop.core.faction.Forms;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.TechnologyRow;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.function.ToIntFunction;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/**
 * All readers against Atelier's real file, on a developer's machine only: the file is private and never on the build server. It prints
 * counts, and no text of the game unless something is wrong with it.
 */
@EnabledIf("theRealFileIsHere")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RealGameFileTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");
    /** A tag, a hole, an icon, a text key, a key of a record or the mark of a draft. */
    static final Pattern RAW = Pattern.compile("[<>{}\\[\\]]|%\\p{Upper}|\\w_\\w|TBD");
    /** A name from inside the game, or two words without a space. Some of the game's texts have such a name rightly, but no page so far. */
    private static final Pattern INNER_NAME = Pattern.compile("\\b\\p{Lu}[\\p{Ll}\\d]+\\p{Lu}");

    private static final Pattern AGAINST = Pattern.compile("When attacking an? (.+) Unit:");
    private static final Pattern MORE_DAMAGE = Pattern.compile("^\\W*Adds (\\d+)% .*Damage$");

    private final JdbcClient database = JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:file:" + FILE + "?immutable=1&open_mode=1"));
    private final Export export = new Export(database, new BadRecords());
    private GameData game;
    private List<String> inBrackets;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    void read() {
        game = GameFile.read(FILE);
        inBrackets = database.sql("SELECT '[' || token || ']' FROM tokens WHERE print = 'asWritten'").query(String.class).stream()
                .map(token -> token.replaceAll("</?i>", "")).toList();
    }

    @Test
    void everyRecordCanBeRead() {
        System.out.println("things with a page " + countByKind(game.things().byKey().values()));
        System.out.println("of these listed " + countByKind(game.things().byKey().values().stream().filter(Thing::listed).toList()));

        assertThat(game.leftOut()).isEmpty();
        assertThat(game.noUseFor().values()).anyMatch(yields -> !yields.isEmpty());
    }

    @Test
    void theUnitsAreComplete() {
        List<Unit> units = game.units().units();
        System.out.printf("units: %d, abilities %d, without combat %d, without upkeep %d%n", units.size(), game.units().abilities().size(),
                units.stream().filter(unit -> unit.combat() == null).count(), units.stream().filter(unit -> unit.upkeep() == null).count());

        assertThat(units).hasSameSizeAs(game.things().byKey().values().stream()
                .filter(thing -> thing.listed() && thing.ref().kind() == Kind.UNIT).toList());
        assertThat(Completeness.missingIn(game)).isEmpty();
    }

    @Test
    void theWordsBehindAStatusAreReadyToPrint() {
        assertThat(game.statusWords().values()).hasSizeGreaterThan(50).noneMatch(RAW.asPredicate()).noneMatch(INNER_NAME.asPredicate());
        assertThat(game.things().byKey().values().stream().filter(thing -> thing.ref().kind() == Kind.ABILITY).map(Thing::effects)
                .filter(lines -> lines.stream().flatMap(line -> line.text().stream()).flatMap(piece -> piece.link().stream())
                        .anyMatch(link -> game.statusWords().containsKey(link.key())))).hasSizeGreaterThan(50);
    }

    @Test
    void whyApprovalFallsIsComplete() {
        Approval approval = game.approval();
        assertThat(approval).extracting(Approval::start, one -> one.cityCap().start(), one -> one.cityCap().first(), one -> one.cityCap().further())
                .doesNotContainNull();
        assertThat(approval.steps()).hasSize(4);
        assertThat(approval.vocations()).hasSize(4);
        assertThat(approval.cityCap().changes()).isNotEmpty();
        assertThat(approval.takenByEvents()).isNotEmpty();
        assertThat(approval.losses()).extracting(loss -> loss.by().kind())
                .contains(Kind.IMPROVEMENT, Kind.POPULATION, Kind.COUNCILOR_EFFECT, Kind.STATUS);
        assertThat(approval.losses().stream().filter(loss -> loss.lines().isEmpty())).as("Corruption").hasSize(1);
        assertThat(approval.overthrow()).isNotNull();
        assertThat(approval.fromFactions()).isNotEmpty();
        assertThat(approval.vocations()).flatExtracting(Vocation::exceptions).anyMatch(one -> one.own().isPresent());
        assertThat(approval.noneByWater()).isNotEmpty();
        assertThat(approval.cityCap().changes()).flatExtracting(change -> change.gauge().stream().toList())
                .allMatch(gauge -> gauge.unit().isPresent());
        assertThat(approval.cityCap().changes()).anyMatch(change -> change.territories().isPresent()).anyMatch(change -> change.gauge().isPresent())
                .anyMatch(change -> change.deed().isPresent());
    }

    /** The panel of a unit has the game's own lines, the fold what the rules of the hits say. */
    @Test
    void theFoldAndTheLinesOfAClassSayTheSame() {
        List<ClassBonus> bonuses = game.units().fight().classBonuses();
        assertThat(game.units().classes()).hasSize(10).allSatisfy(one -> {
            Set<String> inFold = bonuses.stream().filter(bonus -> bonus.by().contains(one.ref()))
                    .map(bonus -> inOneWord(bonus.against()) + " " + bonus.percent()).collect(toSet());
            List<String> lines = one.effects().stream().map(EffectLine::words).toList();
            Set<String> inPanel = IntStream.range(1, lines.size()).filter(line -> AGAINST.matcher(lines.get(line - 1)).matches())
                    .mapToObj(line -> AGAINST.matcher(lines.get(line - 1)).replaceFirst("$1") + " "
                            + MORE_DAMAGE.matcher(lines.get(line)).replaceFirst("$1"))
                    .collect(toSet());
            assertThat(inFold).as(one.ref().name()).isEqualTo(inPanel);
        });
        assertThat(bonuses).allSatisfy(bonus -> assertThat(bonus.by()).isNotEmpty());
    }

    /** Units and Equipment say the same of an item. */
    @Test
    void aBonusOfGearIsTheOneInTheTextOfItsAbility() {
        List<GearBonus> bonuses = game.units().fight().gearBonuses();
        assertThat(bonuses).extracting(bonus -> inOneWord(bonus.against())).contains("Cavalry", "Swarm");
        assertThat(bonuses).allSatisfy(bonus -> {
            Item item = game.equipment().items().stream().filter(one -> one.ref().equals(bonus.item())).findFirst().orElseThrow();
            List<List<String>> lines = item.abilities().stream().map(ability -> game.things().find(ability.key()).orElseThrow().effects().stream()
                    .map(EffectLine::words).toList()).toList();
            assertThat(lines).as(item.ref().name()).anySatisfy(said -> {
                assertThat(AGAINST.matcher(said.getFirst()).replaceFirst("$1")).isEqualTo(inOneWord(bonus.against()));
                assertThat(MORE_DAMAGE.matcher(said.get(1)).replaceFirst("$1")).isEqualTo(bonus.percent() + "");
            });
        });
    }

    /** "Flying Ranged" and "Flying Swarm" are "Flying" too. No class is a Hero. */
    private static String inOneWord(List<Ref> classes) {
        return classes.stream().map(Ref::name).filter(name -> classes.stream().allMatch(other -> other.name().contains(name))).findFirst()
                .orElse("Hero");
    }

    /** What the pages say about a fight and about Approval without a number, in the words of the export or of the game. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "BattleAbility_ShieldDecay       | at the end of the round   | it is not the turn of this Unit's empire and it is round 1 of the battle",
            "BattleAbility_Defend_A          | at the start of the round | it is not the turn of this Unit's empire",
            "BattleAbility_Terrain_Forest    | when the unit arrives on a tile | the target does not stand on a District or a resource deposit",
            "BattleAbility_OpportunityAttack | on an opportunity attack  | this Unit has no ranged attack"})
    void aRuleThatAPageSaysWithoutANumberIsStillThere(String ability, String when, String condition) {
        assertThat(database.sql("SELECT step.value ->> '$.onlyIf.plain' FROM derived_fields does, json_each(does.value, '$.groups') step"
                + " WHERE does.field = 'battleEffects' AND does.path LIKE '%/' || ? || '.json' AND step.value ->> '$.event.plain' = ?")
                .params(ability, when).query(String.class).list()).anyMatch(plain -> plain.contains(condition));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "%UIBattleActionsTypeRetreatFromBattleAsDefenderDescription | If there are no free Tiles available, the Army will be destroyed",
            "%UIBattleActionsTypeRetreatFromBattleAsAttackerDescription | the attack will be canceled",
            "%NestedTooltipGameplay_GameGuard_Description               | the Army will be the one starting the Battle",
            "%NestedTooltipBattle_BattleShield_Description              | used to absorb Damage before",
            "%NestedTooltipBattle_BattleCapturePoint_Description        | Ending a Battle Round on an enemy Command Post will automatically win",
            "%NestedTooltipGameplay_GameRebellion_Description           | rebel Armies are regularly formed, consuming Population",
            "%RevolutionEmpireNotificationDataDescription               | ejected from their seats and all Decrees have been revoked",
            "%NestedTooltipGameplay_GameEmpireApproval_Unstable_Description | Council seats locked",
            "%NestedTooltipGameplay_GameWar_Description                 | the more War Fatigue they suffer",
            "%Effect_Sandshaper_HateWater_Override                      | production near River or Lake Tiles",
            "%NestedTooltipBattle_BattleAttackOfOpportunity_Description | moves away from the Zone of Control"})
    void aTextThatAPageRepeatsIsStillThere(String key, String words) {
        assertThat(database.sql("SELECT text FROM texts WHERE text_key = ? AND ordinal = 0").param(key).query(String.class).single()
                .replaceAll("<[^>]*>|\\[\\w+] ", "")).contains(words);
    }

    /** They count for the City Cap, so the page says so. */
    @Test
    void occupiedCitiesCount() {
        assertThat(database.sql("SELECT change.value ->> '$.PropertyLocalName' FROM records empire, json_each(empire.json, '$.Effects') part,"
                + " json_each(part.value, '$.PropertyEffects') change WHERE empire.path = 'EmpireTypeDescriptors/Tag_Empire_Major.json'"
                + " AND change.value ->> '$.TargetProperty' = 'CityCountingTowardCap'").query(String.class).single())
                .isEqualTo("[\"CityCount\",\"OccupiedCityCount\"]");
    }

    @Test
    void theTechnologiesAreComplete() {
        List<Technology> technologies = game.technologies().technologies();
        System.out.printf("technologies: %d, with an Era %d, for everybody %d, unlocks %d, price lists %d%n", technologies.size(),
                technologies.stream().filter(technology -> technology.era().isPresent()).count(),
                technologies.stream().filter(technology -> technology.onlyFor().isEmpty()).count(),
                technologies.stream().mapToInt(technology -> technology.unlocks().size()).sum(), game.technologies().priceLists().size());

        assertThat(technologies).hasSameSizeAs(game.things().byKey().values().stream()
                .filter(thing -> thing.listed() && thing.ref().kind() == Kind.TECHNOLOGY).toList());
        assertThat(technologies).noneMatch(technology ->
                technology.unlocks().isEmpty() && technology.gives().isEmpty() && technology.effects().isEmpty());
        List<String> dust = technologies.stream().flatMap(technology -> technology.gives().stream()).flatMap(gift -> gift.amountOfDust().stream())
                .toList();
        System.out.println("technologies: Dust that they give " + dust);
        assertThat(dust).isNotEmpty();
        // One does it itself, and one opens a building that does. With another export format there would be none, and no plan would warn.
        assertThat(technologies.stream().flatMap(technology -> technology.makesResearchCheaper().stream()).map(Ref::kind))
                .contains(Kind.TECHNOLOGY, Kind.IMPROVEMENT);
    }

    /** The example of the game summary: eight orders of research from February 2026, with many keys that are gone since. */
    @Test
    void theOrdersOfAnOldGameOpenWhole() throws IOException {
        var report = JsonPath.parse(Path.of("../frontend/public/EL2_EndGame_20260221_090536.json").toFile());
        List<String> factions = report.read("$.allStats.empires[*].factionKey");
        List<Map<String, Object>> steps = report.read("$.techOrder.entries[*]");
        var technologies = OldTechnologies.of(game);

        assertThat(steps).isNotEmpty().allSatisfy(step -> assertThat(
                technologies.find(factions.get((int) step.get("empireIndex")), (String) step.get("technologyDefinitionName")))
                .map(technology -> technology.ref().name()).contains((String) step.get("technologyDisplayName")));
        assertThat(game.technologies().technologies()).extracting(technology -> technology.ref().name())
                .containsAll(OldTechnologies.namesOfDroppedKeys().values());
    }

    /** The file has both under the same name. */
    /** The export calls all nine an enemy. The one of Plague Winds only stands in the village that gives the quest. */
    @Test
    void anArmyIsAnEnemyWhereTheGameSendsItAgainstThePlayer() {
        assertThat(game.quests().events().stream().filter(event -> event.answers().stream().flatMap(answer -> answer.gives().shown().stream())
                .anyMatch(outcome -> outcome.sort() == Sort.ENEMY_ARMY)).map(event -> event.ref().name())).hasSize(8).contains("Healing Waters");
        assertThat(game.quests().quests().stream().filter(Quest::reachable).filter(quest -> quest.answers().stream()
                .flatMap(answer -> answer.tasks().stream()).flatMap(task -> task.gives().stream()).flatMap(gives -> gives.shown().stream())
                .anyMatch(outcome -> outcome.sort() == Sort.OTHER_ARMY)).map(quest -> quest.ref().name())).containsExactly("Plague Winds");
    }

    @Test
    void anOldQuestLeadsToOneThatAPlayerCanGet() {
        var old = OldQuests.of(game.quests().quests());

        assertThat(old.partners()).isNotEmpty().allSatisfy((key, partner) -> {
            assertThat(old.quests().get(partner).reachable()).isTrue();
            assertThat(old.find(key)).contains(old.quests().get(partner).ref());
            assertThat(old.quests().get(key).ref().name()).isEqualTo(old.quests().get(partner).ref().name());
        });
    }

    @Test
    void theCitiesAreComplete() {
        List<District> districts = game.cities().districts();
        List<Building> improvements = game.cities().improvements();
        System.out.printf("cities: %d Districts, %d with a growing price, %d with a level 2, %d with a level 3; %d improvements, %d resources%n",
                districts.size(), districts.stream().filter(one -> one.building().costs().stream().anyMatch(cost -> cost.rule().isPresent())).count(),
                districts.stream().filter(one -> !one.levels().isEmpty()).count(), districts.stream().filter(one -> one.levels().size() > 1).count(),
                improvements.size(), game.cities().resources().size());

        assertThat(improvements).hasSameSizeAs(game.things().byKey().values().stream()
                .filter(thing -> thing.listed() && thing.ref().kind() == Kind.IMPROVEMENT).toList());
        assertThat(districts).isNotEmpty().allMatch(one -> one.levels().size() < 3);
        assertThat(game.cities().resources()).isNotEmpty().noneMatch(resource -> resource.marketPrice() == null)
                .noneMatch(resource -> resource.marketPrice().atStock().isEmpty()).anyMatch(resource -> !resource.givenBy().isEmpty());
        assertThat(districts.stream().flatMap(one -> one.adjacency().stream())).isNotEmpty()
                .allMatch(one -> one.of().isPresent() && one.amount().isPresent());
        assertThat(districts.stream().flatMap(one -> one.building().yields().stream())).anyMatch(Yield::perLevel).anyMatch(one -> !one.districts().isEmpty());
        assertThat(districts.stream().flatMap(one -> one.building().costs().stream()).flatMap(cost -> cost.grows().stream())).hasSizeGreaterThan(20);
        assertThat(districts.stream().flatMap(RealGameFileTest::onlyOnThePage).map(RealGameFileTest::words).filter(this::isRaw)).isEmpty();
    }

    /** The page says these rules in its own words from the numbers. Another sentence in the file is another rule. */
    @Test
    void theRulesOfResourcesAreStillTheSame() {
        var booster = game.cities().resourceRules().booster();
        assertThat(database.sql("SELECT price.value ->> '$.words' FROM derived_fields rules, json_each(rules.value) price"
                + " WHERE field = 'basePrices' AND price.value ->> '$.price' = 'resourceBooster'").query(String.class).list())
                .containsExactly(("A Resource Booster costs %d of its resource for each City, as if there were at least %d, and %d more for each"
                        + " Territory beyond one for each City. It lasts %d turns at every game speed.").formatted(booster.forEachCity(),
                        booster.leastCities(), booster.forEachOtherTerritory(), booster.turns()));
        assertThat(database.sql("SELECT value ->> '$.words' FROM derived_fields WHERE field = 'marketPrice'").query(String.class).list()).isNotEmpty().allMatch(words ->
                game.cities().resources().stream().map(Resource::marketPrice).anyMatch(price -> words.equals(("Its price on the market starts at %d"
                        + " Dust, while the market has none of it. It falls as the market's stock grows, though never below %d, and rises by %d Dust"
                        + " for each one bought there in the last %d turns.")
                        .formatted(price.first(), price.least(), price.forEachBought(), price.turns()))));
    }

    /** Whose traits change something about a kind of District. The other traits about Districts are about City Halls and Ministries. */
    @Test
    void theTraitsThatChangeADistrictAreFound() {
        List<District> districts = game.cities().districts();
        assertThat(districts.stream().flatMap(district -> district.traits().stream().filter(traits -> !traits.lines().isEmpty())
                .map(traits -> district.building().ref().name() + ": " + traits.faction().name())))
                .containsExactlyInAnyOrder("Communal Habitations: Severed Claws", "Keep: Kin of Sheredyn", "Keep: Order of Zelevas",
                        "Pacified Village: Aspects", "Pacified Village: Severed Claws");
        assertThat(districts.stream().flatMap(district -> district.building().effects().stream()).flatMap(line -> line.notFor().stream())
                .flatMap(List::stream).map(Ref::name)).containsExactly("Severed Claws");
    }

    /** What a District says that is not in its tooltip. */
    private static Stream<List<Piece>> onlyOnThePage(District district) {
        Stream<List<Piece>> placement = district.placement().stream().map(District.Rule::text).filter(Objects::nonNull);
        return Stream.concat(placement, district.levels().stream().flatMap(level -> level.adds().stream()).map(EffectLine::text));
    }

    @Test
    void theHeroesAreComplete() {
        Heroes all = game.heroes();
        System.out.printf("heroes: %d, with a faction %d, trees %d, skills %d, to use in a battle %d%n", all.heroes().size(),
                all.heroes().stream().filter(hero -> hero.faction().isPresent()).count(), all.trees().size(), all.skills().size(),
                all.skills().stream().filter(skill -> skill.active().isPresent()).count());

        assertThat(all.heroes()).hasSameSizeAs(listed(Kind.HERO)).noneMatch(hero -> hero.sources().isEmpty() || hero.trees().isEmpty());
        assertThat(all.attributes()).hasSize(4);
        assertThat(all.skills()).noneMatch(skill -> skill.effects().isEmpty() && skill.never().isEmpty());
        assertThat(all.hirePrices()).isNotNull();
        assertThat(Stream.concat(all.councilorEffects().stream().map(CouncilorEffect::seat),
                all.skills().stream().flatMap(skill -> skill.active().stream()).map(Active::use))).noneMatch(this::isRaw);
    }

    @Test
    void everyRandomNotableOfTheCouncilIsThere() {
        int pools = database.sql("SELECT count(*) FROM derived_fields found, json_each(found.value, '$.random') WHERE field = 'councilorSources'").query(Integer.class).single();
        Collection<CouncilPeople> people = game.codex().council().values();
        System.out.printf("random Notables: %d, heroes without a page: %d%n", pools, people.stream().mapToInt(one -> one.heroes().size()).sum());

        assertThat(people.stream().flatMap(one -> one.random().stream())).hasSize(pools).hasSizeGreaterThan(50);
        assertThat(people.stream().flatMap(one -> one.heroes().stream())).isNotEmpty().doesNotHaveDuplicates();
    }

    /** What the site says of these is written in its words, so it has to stay true: of the last ones the game's text names only the enemies. */
    @Test
    void anAbilityThatReachesOthersInAnotherWaySaysSoItself() {
        assertThat(textsReaching(Reach.ENEMIES_BESIDE_DEFENDER)).isNotEmpty()
                .allSatisfy(text -> assertThat(text).contains("When attacking:", "When defending:", "to adjacent enemy Units"));
        assertThat(textsReaching(Reach.BESIDE_NEW_TILE)).isNotEmpty()
                .allSatisfy(text -> assertThat(text).contains("on an empty Tile:", "Teleports to", "to adjacent enemy Units").doesNotContain("friendly"));
    }

    private List<String> textsReaching(Reach reach) {
        return game.codex().relations().stream().filter(one -> one.reaches().contains(reach)).map(one -> game.things().find(one.by().key()).orElseThrow())
                .map(thing -> thing.effects().stream().map(line -> words(line.text())).collect(Collectors.joining("\n"))).toList();
    }

    @Test
    void theEquipmentIsComplete() {
        Equipment all = game.equipment();
        System.out.printf("items: %d, with a bonus %d, with neither bonus nor ability %d, with loot %d in %d places%n", all.items().size(),
                all.items().stream().filter(item -> !item.bonus().isEmpty()).count(),
                all.items().stream().filter(item -> item.bonus().isEmpty() && item.abilities().isEmpty()).count(),
                all.items().stream().filter(item -> !item.loot().isEmpty()).count(), all.loot().size());

        assertThat(all.items()).hasSameSizeAs(listed(Kind.EQUIPMENT)).noneMatch(item -> item.sources().isEmpty() && item.loot().isEmpty());
        assertThat(all.loot()).noneMatch(place -> place.against().isEmpty() && place.names().isEmpty());
        assertThat(all.loot().stream().flatMap(place -> place.names().stream())).noneMatch(this::isRaw);
    }

    /** Whoever compares two factions must not read that one of them lacks what it has under the same name, in another Era or form. */
    @Test
    void whatTwoFactionsHaveInDifferentFormsIsKnownForEveryPair() {
        Forms forms = Forms.of(game.technologies(), game.cities(), game.things());
        List<Ref> major = game.majorFactions().stream().map(MajorFaction::ref).toList();
        List<String> without = new ArrayList<>();
        for (Ref one : major) {
            for (Ref other : major.subList(major.indexOf(one) + 1, major.size())) {
                Set<String> technologies = different(one, other, game.technologies().technologies(), Technology::ref, Technology::onlyFor);
                assertThat(differentIn(forms.technologies(), TechnologyRow::ref, one, other)).as(one.name() + " and " + other.name())
                        .isEqualTo(technologies);
                assertThat(differentIn(forms.buildings(), BuildingRow::ref, one, other)).as(one.name() + " and " + other.name())
                        .isEqualTo(different(one, other, game.cities().buildings(), Building::ref, Building::onlyFor));
                if (technologies.isEmpty()) {
                    without.add(one.name() + " and " + other.name());
                }
            }
        }
        assertThat(without).containsExactly("Order of Zelevas and Severed Claws");
        // Looked up by hand, the first two in another Era and the others in another form.
        assertThat(differentIn(forms.technologies(), TechnologyRow::ref, named(major, "Kin of Sheredyn"), named(major, "Order of Zelevas")))
                .containsExactlyInAnyOrder("Stonework", "Shock Tactics", "Citizenship", "Public Works", "Dramatic Arts", "Glory of Empire",
                        "Imperial Bureaucracy");
    }

    private static Ref named(List<Ref> some, String name) {
        return some.stream().filter(one -> one.name().equals(name)).findFirst().orElseThrow();
    }

    /** The names under which each of the two has another one. */
    private static <T> Set<String> different(Ref one, Ref other, List<T> all, Function<T, Ref> ref, Function<T, List<Ref>> onlyFor) {
        Function<Ref, Map<String, Set<Ref>>> of = faction -> all.stream()
                .filter(thing -> onlyFor.apply(thing).isEmpty() || onlyFor.apply(thing).contains(faction)).map(ref)
                .collect(groupingBy(Ref::name, toSet()));
        Map<String, Set<Ref>> others = of.apply(other);
        return of.apply(one).entrySet().stream().filter(mine -> others.containsKey(mine.getKey()) && !others.get(mine.getKey()).equals(mine.getValue()))
                .map(Map.Entry::getKey).collect(toSet());
    }

    private static <T> Set<String> differentIn(List<Forms.Form<T>> forms, Function<T, Ref> ref, Ref one, Ref other) {
        return different(one, other, forms, form -> ref.apply(form.row()), Forms.Form::factions);
    }

    /** Every faction has something of its own in each of these lists, and none of its texts shows the inside of the game. */
    @Test
    void theFactionsAreComplete() {
        List<MajorFaction> major = game.majorFactions();
        List<MinorFaction> minor = game.minorFactions();
        System.out.printf("factions: %d and %d minor, traits %d, gauge steps %d, stances %d, actions %d, prices %d, words %d, cannot have %d%n",
                major.size(), minor.size(), sum(major, one -> one.traits().size()),
                sum(major, one -> one.gauges().stream().mapToInt(gauge -> gauge.steps().size()).sum()), sum(major, one -> one.stances().size()),
                sum(major, one -> one.actions().size()), sum(major, one -> one.prices().size()), sum(major, one -> one.terms().size()),
                sum(major, one -> one.cannotHave().count()));

        assertThat(major).hasSameSizeAs(listed(Kind.MAJOR_FACTION)).noneMatch(one -> one.traits().isEmpty() || one.units().isEmpty()
                || one.heroes().isEmpty() || one.technologies().isEmpty() || one.buildings().isEmpty() || one.populations().isEmpty()
                || one.startsWith().isEmpty() || one.playedByTheComputer().isEmpty() || one.story().starts().isEmpty());
        assertThat(minor).hasSameSizeAs(listed(Kind.MINOR_FACTION)).noneMatch(one -> one.alliance().isEmpty() || one.units().isEmpty()
                || one.buildings().isEmpty() || one.populations().isEmpty() || one.quests().isEmpty() || one.joining().populationFor().isEmpty());
        assertThat(major.stream().flatMap(RealGameFileTest::onlyOnThePage)).noneMatch(this::isRaw);
        assertThat(minor.stream().flatMap(one -> one.joining().prices().stream()).map(MinorFaction.Price::amount)).noneMatch(this::isRaw);
    }

    @Test
    void theTreatiesAreComplete() {
        List<Treaty> treaties = game.treaties().all();
        System.out.printf("treaties: %d, with a condition %d, that end another %d, that bring a truce %d, with effects %d%n", treaties.size(),
                treaties.stream().filter(one -> !one.conditions().isEmpty()).count(), treaties.stream().filter(one -> !one.ends().isEmpty()).count(),
                treaties.stream().filter(one -> one.truce().isPresent()).count(),
                treaties.stream().filter(one -> !one.effects().isEmpty()).count());

        assertThat(treaties).filteredOn(one -> !one.notCertain().isEmpty()).extracting(one -> one.ref().name())
                .containsExactly("Unjustified War");
        assertThat(treaties).filteredOn(Treaty::turnsNotKnown).extracting(one -> one.ref().name()).containsExactly("Keep your Called");
        assertThat(treaties).filteredOn(one -> one.tribute().isPresent()).hasSize(2);
        assertThat(treaties).filteredOn(one -> !one.opinions().isEmpty()).hasSize(12);
        List<String> forCoral = treaties.stream().flatMap(one -> one.effects().stream()).flatMap(line -> line.really().stream())
                .map(EffectLine.Amount::amount).toList();
        List<String> discounts = game.treaties().discounts().stream().map(one -> one.from().name() + " " + one.percent()).toList();
        System.out.println("treaties: for Coral " + forCoral + ", discounts " + discounts);
        assertThat(forCoral).isNotEmpty();
        assertThat(discounts).isNotEmpty();
        assertThat(treaties).hasSameSizeAs(listed(Kind.TREATY)).noneMatch(one -> one.text().isEmpty());
        assertThat(treaties.stream().flatMap(one -> Stream.of(one.conditions(), one.instead()).flatMap(List::stream)).map(Treaty.Condition::text))
                .noneMatch(this::isRaw);
        assertThat(treaties.stream().flatMap(one -> one.toPropose().changes().stream()).map(Treaty.Change::text)).noneMatch(this::isRaw);
    }

    @Test
    void theCodexIsComplete() {
        Codex codex = Codex.of(game);
        List<Entry> entries = game.things().byKey().values().stream().filter(Thing::listed)
                .map(thing -> codex.find(thing.ref().key()).orElseThrow()).toList();
        System.out.printf("codex: %d entries, nothing gives %d, not known what gives %d, by a rule of the battle %d%n", entries.size(),
                entries.stream().filter(one -> one.origin().equals(Optional.of(Origin.NOTHING))).count(),
                entries.stream().filter(one -> one.origin().equals(Optional.of(Origin.NOT_KNOWN))).count(),
                entries.stream().filter(Entry::ruleOfBattle).count());

        assertThat(entries).filteredOn(one -> one.ref().kind() == Kind.STATUS).allMatch(one -> one.status().isPresent());
        assertThat(named(entries, "Slowed II", Kind.STATUS)).singleElement().satisfies(slowed -> {
            assertThat(slowed.broughtBy().orElseThrow()).filteredOn(cause -> cause.by().kind() == Kind.ABILITY).hasSize(7);
            assertThat(slowed.spreadBy().orElseThrow()).extracting(cause -> cause.by().name()).containsExactly("Fear of God");
        });
        assertThat(named(entries, "Serfdom", Kind.TRAIT)).filteredOn(one -> one.points().isEmpty()).singleElement().satisfies(serfdom -> {
            assertThat(serfdom.whoHas().orElseThrow()).extracting(Owner::name).contains("Last Lords");
            assertThat(serfdom.neededBy().orElseThrow()).extracting(Ref::name).contains("Lord's Estate");
        });

        assertThat(named(entries, "Fortification", Kind.TERM)).singleElement().satisfies(word ->
                assertThat(word.text().map(EffectLine::words).orElseThrow()).contains("represents the defensive strength of its walls", "take damage equal to"));
        assertThat(entries).filteredOn(one -> one.ref().kind() == Kind.RESOURCE_DEPOSIT).isNotEmpty().allSatisfy(deposit ->
                assertThat(deposit.brings().orElseThrow()).extracting(one -> one.ref().kind()).containsExactlyInAnyOrder(Kind.RESOURCE, Kind.EXTRACTOR));
        assertThat(entries).filteredOn(one -> one.ref().kind() == Kind.COUNCILOR_EFFECT).allMatch(one -> one.councilor().isPresent());

        List<EffectRow> effects = EffectRow.all(game, codex);
        System.out.printf("effects: %s%n", effects.stream().collect(Collectors.groupingBy(EffectRow::group, TreeMap::new, Collectors.counting())));
        assertThat(effects).extracting(EffectRow::group).contains(EffectRow.Group.values());
        assertThat(effects.stream().flatMap(row -> row.does().stream()).flatMap(Set::stream)).contains(Does.values());
    }

    private static List<Entry> named(List<Entry> entries, String name, Kind kind) {
        return entries.stream().filter(one -> one.ref().kind() == kind && one.ref().name().equals(name)).toList();
    }

    private static int sum(List<MajorFaction> factions, ToIntFunction<MajorFaction> count) {
        return factions.stream().mapToInt(count).sum();
    }

    /** What a faction says that no other page does. */
    private static Stream<String> onlyOnThePage(MajorFaction faction) {
        Stream<List<Piece>> texts = Stream.concat(
                Stream.of(faction.introduction(), faction.summary(), faction.lore(), faction.archetypeText()),
                faction.howItPlays().stream().map(MajorFaction.Card::text));
        Stream<String> names = Stream.of(faction.quote(), faction.affinity(), faction.difficulty(), faction.archetype(), faction.leader());
        return Stream.of(texts.map(RealGameFileTest::words), names, faction.prices().stream().map(MajorFaction.PriceRule::text),
                faction.ownSeats().stream().map(MajorFaction.Seat::text), faction.gauges().stream().map(MajorFaction.Gauge::name),
                faction.actions().stream().flatMap(action -> action.costs().stream()).map(FactionAction.Price::amount)).flatMap(all -> all);
    }

    private List<Thing> listed(Kind kind) {
        return game.things().byKey().values().stream().filter(thing -> thing.listed() && thing.ref().kind() == kind).toList();
    }

    @Test
    void noPageShowsRawMarkup() {
        Collection<Thing> things = game.things().byKey().values();
        List<String> names = things.stream().map(thing -> thing.ref().name()).toList();
        List<String> texts = things.stream().flatMap(thing -> Stream.concat(thing.text().stream(), thing.effects().stream().map(EffectLine::text)))
                .map(RealGameFileTest::words).toList();
        List<String> amounts = things.stream().flatMap(thing -> thing.effects().stream()).flatMap(line -> line.really().stream())
                .flatMap(really -> Stream.concat(really.of().stream(), Stream.of(really.amount()))).toList();
        System.out.println("shown: " + names.size() + " names and " + texts.size() + " texts and lines, " + amounts.size() + " of them with another amount in play");

        assertThat(Stream.of(names, texts, amounts).flatMap(List::stream).filter(text -> isRaw(text) || INNER_NAME.matcher(text).find())).isEmpty();
    }

    /** Wider than what the site shows today: every line of text in the file, and every line that Atelier made. */
    @Test
    void everyTextOfTheGameIsReadyToPrintOrStaysAway() {
        var tokens = Token.read(export);
        var texts = new RichText(tokens, new Catalogue(export, new RichText(tokens, Map.of())).byKey());
        List<String> written = database.sql("""
                SELECT text FROM texts WHERE text IS NOT NULL AND unfinished = 0
                UNION ALL
                SELECT coalesce(line.value ->> '$.words', line.value ->> '$.text') FROM derived_fields field, json_each(field.value) line
                WHERE field.field = 'tooltipLines' AND coalesce(line.value ->> '$.words', line.value ->> '$.text') IS NOT NULL
                """).query(String.class).list();
        List<List<Piece>> ready = written.stream().map(texts::read).flatMap(Optional::stream).toList();
        List<Piece> pieces = ready.stream().flatMap(List::stream).toList();
        System.out.printf("all texts: %d, ready %d in %d pieces, with %d links and %d icons; %d stay away, %d of them with a hole%n", written.size(),
                ready.size(), pieces.size(), pieces.stream().filter(piece -> piece.link().isPresent()).count(),
                pieces.stream().filter(piece -> piece.icon().isPresent()).count(), written.size() - ready.size(),
                written.stream().filter(text -> text.contains("{")).count());

        assertThat(ready.stream().map(RealGameFileTest::words).filter(this::isRaw)).isEmpty();
    }

    private static Map<String, Long> countByKind(Collection<Thing> things) {
        Map<String, Long> counts = new TreeMap<>(things.stream().collect(Collectors.groupingBy(thing -> thing.ref().kind().toString(), Collectors.counting())));
        counts.put("ALL", (long) things.size());
        return counts;
    }

    private static String words(List<Piece> pieces) {
        return pieces.stream().flatMap(piece -> piece.text().stream()).collect(Collectors.joining());
    }

    /** Some brackets belong to the text: a leader who growls. */
    private boolean isRaw(String text) {
        String rest = text;
        for (String sound : inBrackets) {
            rest = rest.replace(sound, "");
        }
        return RAW.matcher(rest).find();
    }
}
