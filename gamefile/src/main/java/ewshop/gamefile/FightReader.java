package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.flatMapping;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.domain.Equipment;
import ewshop.domain.Fight;
import ewshop.domain.Fight.BesideEnemy;
import ewshop.domain.Fight.ByDifficulty;
import ewshop.domain.Fight.Charge;
import ewshop.domain.Fight.ClassBonus;
import ewshop.domain.Fight.GearBonus;
import ewshop.domain.Fight.StrikingBack;
import ewshop.domain.Fight.Surrounded;
import ewshop.domain.Fight.Wounded;
import ewshop.domain.Item;
import ewshop.domain.Ref;
import ewshop.domain.Winning.Difficulty;
import ewshop.gamefile.RuleNumbers.Operation;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what the game does to every unit in a battle. */
final class FightReader {
    private static final String EVERY_UNIT = "UnitDescriptor/UnitDescriptor_UnitPrototype_Unit.json";
    private static final String LAND_UNIT = "UnitDescriptor/UnitDescriptor_UnitPrototype_LandUnit.json";
    private static final String NOT_ON_A_SHIP = "not Effect_Status_Unit_IsEmbarked";
    private static final String GROUND = "BattleAbilityDefinition_Terrain_Descriptor/UnitAbility_Terrain_%s_Descriptor.json";
    private static final String STATUS = "UnitStatusDescriptor_Battle/Effect_Status_Unit_Battle_%s.json";

    /** It is 1 without any bonus, and multiplies the Damage. */
    private static final String DAMAGE = "DamageBonusModifier";
    private static final String DEFENSE = "DamageReductionFlat";

    /** A share of the Defense × (what is more of 0 and the enemies beside the unit - 2). */
    private static final String FOR_EACH_ENEMY = "[10,10,9,10,1,6,2]";
    /** 0.1 + (0.5 - the share of Health that is left) × 0.5. */
    private static final String FOR_LOST_HEALTH = "[10,10,9,1,10,2,0]";

    private static final String SHIELD_OF_A_GUARD = """
            SELECT effect.value ->> '$.amount.base' FROM derived_fields ability, json_each(ability.value, '$.groups') part,
                json_each(part.value, '$.effects') effect
            WHERE ability.path = 'BattleAbilityDefinition_Abilities/BattleAbility_Guarding.json' AND ability.field = 'battleEffects'
                AND effect.value ->> '$.kind' = 'shield' AND effect.value ->> '$.amount.ofMaxHealth' = 0
                AND json_array_length(effect.value, '$.amount.terms') = 0
            """;

    /** Which abilities the units of a class have from it. Some come from another class that it is made of. */
    private static final String WITH_CLASSES = """
            WITH given AS (
                SELECT DISTINCT class.to_path AS holder, ability.to_path AS ability FROM derived_links ability
                JOIN derived_links class ON class.path = ability.path AND class.field = 'classAbilities' AND class.place = '$.class'
                WHERE ability.field = 'classAbilities' AND ability.place LIKE '%.ability' AND ability.path LIKE 'UnitDefinition%'
            )
            """;

    /**
     * Before a hit on a unit with a certain mark, the one that hits gets an effect.
     * Materialized, or SQLite unpacks the JSON again for every ability.
     */
    private static final String BONUSES = """
            , asked AS MATERIALIZED (
                SELECT does.path, does.category, step.key AS step, condition.key AS condition, condition.value ->> '$.target.code' AS target
                FROM derived_fields does JOIN json_each(does.value, '$.groups') step
                JOIN json_each(step.value, '$.onlyIf.conditions') condition ON condition.value ->> '$.type' = 'BattleCondition_HasDescriptor'
                    AND condition.value ->> '$.not' = 0
                WHERE does.field = 'battleEffects' AND step.value ->> '$.event.names[0]' = 'PreAttack'
                    AND step.value ->> '$.effects[0].kind' = 'addModifier'
            )
            SELECT given.holder, mark.to_path AS mark, bonus.to_path AS effect FROM given
            JOIN derived_links part ON part.path = given.ability AND part.field = 'abilityEffects'
            JOIN asked ON asked.path = part.to_path
            JOIN derived_links mark ON mark.path = asked.path AND mark.field = 'battleEffects'
                AND mark.place = '$.groups[' || asked.step || '].onlyIf.conditions[' || asked.condition || '].descriptor'
            JOIN derived_links bonus ON bonus.path = asked.path AND bonus.field = 'battleEffects'
                AND bonus.place = '$.groups[' || asked.step || '].effects[0].records[0].key'
            """;
    private static final String CLASS_BONUSES = WITH_CLASSES + BONUSES
            + "WHERE asked.category = 'BattleAbilityDefinition_Class' AND asked.target = 3";
    /** The equipment says "the adversary" for the same unit. */
    private static final String ABILITY_BONUSES =
            "WITH given AS (SELECT DISTINCT path AS holder, path AS ability FROM derived_links WHERE field = 'abilityEffects')" + BONUSES
                    + "WHERE asked.target IN (3, 4)";

    private static final String MARKS = WITH_CLASSES + """
            SELECT DISTINCT given.holder, mark.to_path AS mark FROM given
            JOIN edges mark ON mark.from_path = given.ability AND mark.json_pointer LIKE '/DescriptorReferences/%' AND mark.proof = 'proven'
            """;
    private static final String MARK_OF_HEROES = "UnitDescriptor_Effect/Effect_Unit_HeroTag.json";

    private static final String WEAK_BESIDE_ENEMIES = WITH_CLASSES + """
            SELECT DISTINCT given.holder FROM given
            JOIN derived_links part ON part.path = given.ability AND part.field = 'abilityEffects'
            JOIN derived_links status ON status.path = part.to_path AND status.field = 'battleEffects'
                AND status.to_path LIKE '%/Status_Unit_BreakRangedDamage.json'
            """;

    /** The free hit on whoever walks away asks for a tag that its target must not have, and an ability can give it. */
    private static final String SLIP_AWAY = WITH_CLASSES + """
            SELECT DISTINCT given.holder FROM given JOIN records ability ON ability.path = given.ability
            JOIN derived_fields hit ON hit.path = 'BattleAbilityDefinition_CommonRules/BattleAbility_OpportunityAttack.json'
                AND hit.field = 'battleEffects'
            JOIN json_each(hit.value, '$.groups') step
            JOIN json_each(step.value, '$.onlyIf.conditions') asked ON asked.value ->> '$.type' = 'BattleCondition_HasUnitTag'
                AND asked.value ->> '$.target.code' = 3 AND asked.value ->> '$.not' = 1
            WHERE ability.json ->> '$.TagAsAbility' = asked.value ->> '$.unitTag'
            """;

    private static final String TEXT = "SELECT text FROM texts WHERE text_key = :key";
    private static final Pattern MOST_ROUNDS = Pattern.compile("up to (\\w+) Battle Rounds");
    private static final Pattern LOST_HEALTH = Pattern.compile("losing Army are damaged for (\\d+)% of their max");
    /** In the order of their keys the best one stands first. */
    private static final String OUTLOOKS = "SELECT text FROM texts WHERE text_key LIKE '\\%BattleTendancy%Title' ESCAPE '\\' ORDER BY text_key";

    /** @param holder a class or an ability */
    private record Bonus(String holder, String mark, String effect) {}

    private record Mark(String holder, String mark) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final RuleNumbers numbers;
    private final BadRecords bad;

    FightReader(Export export, Catalogue catalogue, RichText texts) {
        export.needs("classAbilities", "battleEffects", "abilityEffects");
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        numbers = new RuleNumbers(export);
        bad = export.bad();
    }

    Fight read(List<Difficulty> difficulties, Equipment equipment) {
        Map<String, List<Ref>> marked = export.sql(MARKS).query(Mark.class).stream()
                .collect(groupingBy(Mark::mark, flatMapping(one -> catalogue.at(one.holder).stream(), toList())));
        return Fight.builder()
                .strikingBack(strikingBack())
                .charge(charge())
                .slippingAway(classes(SLIP_AWAY, "class that nobody hits when it walks away"))
                .classBonuses(classBonuses(marked))
                .gearBonuses(gearBonuses(marked, equipment.items()))
                .higherDamage(percent("BattleAbility_Descriptor/BattleAbility_Descriptor_ElevationBonus.json", DAMAGE))
                .securedDefense(points(GROUND.formatted("SecuredPosition"), DEFENSE))
                .forestDefense(points(GROUND.formatted("Forest"), DEFENSE))
                .riverDefense(points(GROUND.formatted("DriedRiver"), DEFENSE))
                .surrounded(surrounded())
                .besideEnemy(besideEnemy())
                .defendingDefense(points(STATUS.formatted("DefensePosture_1"), DEFENSE))
                .wounded(wounded())
                .guardShield(guardShield())
                .retreatHealth(percent(EVERY_UNIT, "BattleRetreatDamage"))
                .commandPostHealth(inText("%BattleVictoryTypeAttritionDescription", LOST_HEALTH).map(Integer::valueOf).orElse(null))
                .minorFactionHealth(percent("EmpireTypeDescriptors/Tag_Empire_Minor.json", "BattleAttritionDamage"))
                .mostRounds(inText("%NestedTooltipGameplay_GameBattle_Description", MOST_ROUNDS).orElse(null))
                .outlooks(outlooks())
                .computer(difficulties.stream().map(one -> new ByDifficulty(one.name(), one.yourUnits(), one.theirUnits())).toList())
                .build();
    }

    private @Nullable StrikingBack strikingBack() {
        Integer times = numbers.added(LAND_UNIT, "RetaliationToken", NOT_ON_A_SHIP).flatMap(this::pointsIfWhole).orElse(null);
        Integer percent = numbers.added(LAND_UNIT, "RetaliateDamageModifier", NOT_ON_A_SHIP).flatMap(this::percentIfWhole).orElse(null);
        return times == null || percent == null ? null : new StrikingBack(times, percent);
    }

    private @Nullable Charge charge() {
        List<Charges.Charge> charges = Charges.in(export).stream().filter(Charges.Charge::ofUnits).toList();
        List<Integer> tiles = charges.stream().map(Charges.Charge::tiles).distinct().toList();
        bad.reportIfNone("one number of tiles for a charge", tiles.stream().filter(_ -> tiles.size() == 1));
        return tiles.size() == 1 ? new Charge(tiles.getFirst(), pages(charges.stream().map(Charges.Charge::byClass))) : null;
    }

    private @Nullable BesideEnemy besideEnemy() {
        List<Ref> weak = classes(WEAK_BESIDE_ENEMIES, "class that is weak beside an enemy");
        return numbers.added(STATUS.formatted("BreakRangedDamage"), DAMAGE).flatMap(damage ->
                bad.leaveOutIfBad("A Unit beside an enemy", "rule", () -> new BesideEnemy(percent(damage), weak))).orElse(null);
    }

    private List<Ref> classes(String sql, String what) {
        List<Ref> classes = pages(export.sql(sql).query(String.class).stream());
        bad.reportIfNone(what, classes.stream());
        return classes;
    }

    private @Nullable Surrounded surrounded() {
        return numbers.ofRule("BattleAbility_Descriptor/BattleAbility_Descriptor_Encirclement.json", DEFENSE, Operation.ADDS_A_SHARE, FOR_EACH_ENEMY)
                .flatMap(rule -> bad.leaveOutIfBad("A Unit that is surrounded", "rule", () -> {
                    if (rule.get(1).signum() != 0) {
                        throw new IllegalStateException("another number to begin with: " + rule.get(1));
                    }
                    return new Surrounded(rule.get(2).intValueExact() + 1, percent(rule.getFirst()));
                })).orElse(null);
    }

    private @Nullable Wounded wounded() {
        return numbers.ofRule("UnitStatusDescriptor_DamagedDebuff/Effect_Status_Unit_Damaged.json", DAMAGE, Operation.TAKES_AWAY, FOR_LOST_HEALTH)
                .flatMap(rule -> bad.leaveOutIfBad("A wounded Unit", "rule", () -> new Wounded(percent(rule.get(1)),
                        percent(rule.getFirst().negate()), percent(rule.getFirst().add(rule.get(1).multiply(rule.get(2))).negate())))).orElse(null);
    }

    private @Nullable Integer guardShield() {
        List<Integer> shields = export.sql(SHIELD_OF_A_GUARD).query(Integer.class).list();
        bad.reportIfNone("Shield for an army that guards", shields.stream());
        return shields.size() == 1 ? shields.getFirst() : null;
    }

    private List<ClassBonus> classBonuses(Map<String, List<Ref>> marked) {
        Map<String, List<Bonus>> byMark = export.sql(CLASS_BONUSES).query(Bonus.class).stream().collect(groupingBy(Bonus::mark));
        List<ClassBonus> bonuses = byMark.entrySet().stream()
                .flatMap(one -> bad.leaveOutIfBad(one.getKey(), "bonus against a class", () ->
                        classBonus(one.getKey(), one.getValue(), marked.getOrDefault(one.getKey(), List.of()))).stream())
                .sorted(comparing(bonus -> bonus.by().getFirst(), Ref.BY_NAME)).toList();
        bad.reportIfNone("class with a bonus against another one", bonuses.stream());
        return bonuses;
    }

    private ClassBonus classBonus(String mark, List<Bonus> bonuses, List<Ref> against) {
        if (against.isEmpty() && !mark.equals(MARK_OF_HEROES)) {
            throw new IllegalStateException("is the mark of no class");
        }
        Optional<BigDecimal> damage = OneNumber.of(bonuses.stream().flatMap(bonus -> numbers.added(bonus.effect, DAMAGE).stream()));
        return new ClassBonus(percent(damage.orElseThrow()), inOrder(bonuses.stream().map(bonus -> catalogue.page(bonus.holder))),
                inOrder(against.stream()));
    }

    /** An ability that asks for something else than a class, such as Encircled, has no mark of one. */
    private List<GearBonus> gearBonuses(Map<String, List<Ref>> marked, List<Item> items) {
        return export.sql(ABILITY_BONUSES).query(Bonus.class).stream().filter(bonus -> marked.containsKey(bonus.mark))
                .flatMap(bonus -> items.stream().filter(item -> catalogue.at(bonus.holder).filter(item.abilities()::contains).isPresent())
                        .flatMap(item -> percentOf(bonus).map(percent ->
                                new GearBonus(percent, item.ref(), item.heroClass(), inOrder(marked.get(bonus.mark).stream()))).stream()))
                .sorted(comparing(GearBonus::item, Ref.BY_NAME)).toList();
    }

    private Optional<Integer> percentOf(Bonus bonus) {
        return numbers.added(bonus.effect, DAMAGE).flatMap(this::percentIfWhole);
    }

    private List<Ref> pages(Stream<String> classes) {
        return inOrder(classes.flatMap(path -> catalogue.at(path).stream()));
    }

    private static List<Ref> inOrder(Stream<Ref> classes) {
        return classes.distinct().sorted(Ref.BY_NAME).toList();
    }

    /** For a number that the game has only in words. */
    private Optional<String> inText(String key, Pattern number) {
        Optional<String> found = export.sql(TEXT).param("key", key).query(String.class).stream().map(number::matcher).filter(Matcher::find)
                .map(sentence -> sentence.group(1)).findFirst();
        bad.reportIfNone("sentence with \"" + number + "\"", found.stream());
        return found;
    }

    private List<String> outlooks() {
        List<String> outlooks = export.sql(OUTLOOKS).query(String.class).stream().flatMap(text -> texts.plain(text).stream()).toList();
        bad.reportIfNone("name for a battle before it begins", outlooks.stream());
        return outlooks;
    }

    private @Nullable Integer points(String effect, String property) {
        return numbers.added(effect, property).flatMap(this::pointsIfWhole).orElse(null);
    }

    private @Nullable Integer percent(String effect, String property) {
        return numbers.added(effect, property).flatMap(this::percentIfWhole).orElse(null);
    }

    private Optional<Integer> pointsIfWhole(BigDecimal number) {
        return bad.leaveOutIfBad(number + " points in a fight", "whole number", number::intValueExact);
    }

    private Optional<Integer> percentIfWhole(BigDecimal share) {
        return bad.leaveOutIfBad(share + " as a share in a fight", "whole percentage", () -> percent(share));
    }

    private static int percent(BigDecimal share) {
        return share.movePointRight(2).intValueExact();
    }
}
