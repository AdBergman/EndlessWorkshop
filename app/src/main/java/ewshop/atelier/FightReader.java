package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.flatMapping;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.atelier.RuleNumbers.Operation;
import ewshop.core.Fight;
import ewshop.core.Fight.ByDifficulty;
import ewshop.core.Fight.ClassBonus;
import ewshop.core.Fight.StrikingBack;
import ewshop.core.Fight.Surrounded;
import ewshop.core.Fight.Wounded;
import ewshop.core.Ref;
import ewshop.core.Winning.Difficulty;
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

    /** Which class brings which ability to its units. A class that is made of two names the other one for what it has from there. */
    private static final String GIVEN_BY_CLASSES = """
            SELECT DISTINCT giver.to_path AS by_class, ability.to_path AS ability FROM derived_links ability
            JOIN derived_links giver ON giver.path = ability.path AND giver.field = 'classAbilities'
                AND giver.place = replace(ability.place, '.ability', '.from')
            WHERE ability.field = 'classAbilities' AND ability.place LIKE '%.ability' AND ability.path LIKE 'UnitDefinition%'
            """;

    /** Before a hit on a unit with a certain mark, the one that hits gets an effect. */
    private static final String CLASS_BONUSES = "WITH given AS (" + GIVEN_BY_CLASSES + """
            )
            SELECT given.by_class, mark.to_path AS mark, bonus.to_path AS effect FROM given
            JOIN derived_links part ON part.path = given.ability AND part.field = 'abilityEffects'
            JOIN derived_fields does ON does.path = part.to_path AND does.field = 'battleEffects'
            JOIN json_each(does.value, '$.groups') step
            JOIN json_each(step.value, '$.onlyIf.conditions') asked ON asked.value ->> '$.type' = 'BattleCondition_HasDescriptor'
                AND asked.value ->> '$.target.code' = 3 AND asked.value ->> '$.not' = 0
            JOIN derived_links mark ON mark.path = does.path AND mark.field = 'battleEffects'
                AND mark.place = '$.groups[' || step.key || '].onlyIf.conditions[' || asked.key || '].descriptor'
            JOIN derived_links bonus ON bonus.path = does.path AND bonus.field = 'battleEffects'
                AND bonus.place = '$.groups[' || step.key || '].effects[0].records[0].key'
            WHERE does.category = 'BattleAbilityDefinition_Class' AND step.value ->> '$.event.names[0]' = 'PreAttack'
                AND step.value ->> '$.effects[0].kind' = 'addModifier'
            """;

    private static final String MARKS = "WITH given AS (" + GIVEN_BY_CLASSES + """
            )
            SELECT DISTINCT given.by_class, mark.to_path AS mark FROM given
            JOIN edges mark ON mark.from_path = given.ability AND mark.json_pointer LIKE '/DescriptorReferences/%' AND mark.proof = 'proven'
            """;
    private static final String MARK_OF_HEROES = "UnitDescriptor_Effect/Effect_Unit_HeroTag.json";

    private static final String ABOUT_A_BATTLE = "SELECT text FROM texts WHERE text_key = '%NestedTooltipGameplay_GameBattle_Description'";
    private static final Pattern MOST_ROUNDS = Pattern.compile("up to (\\w+) Battle Rounds");
    /** In the order of their keys the best one stands first. */
    private static final String OUTLOOKS = "SELECT text FROM texts WHERE text_key LIKE '\\%BattleTendancy%Title' ESCAPE '\\' ORDER BY text_key";

    private record Bonus(String byClass, String mark, String effect) {}

    private record Mark(String byClass, String mark) {}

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

    Fight read(List<Difficulty> difficulties) {
        return Fight.builder()
                .strikingBack(strikingBack())
                .classBonuses(classBonuses())
                .higherDamage(percent(numbers.added("BattleAbility_Descriptor/BattleAbility_Descriptor_ElevationBonus.json", DAMAGE)))
                .securedDefense(points(numbers.added(GROUND.formatted("SecuredPosition"), DEFENSE)))
                .forestDefense(points(numbers.added(GROUND.formatted("Forest"), DEFENSE)))
                .riverDefense(points(numbers.added(GROUND.formatted("DriedRiver"), DEFENSE)))
                .surrounded(surrounded())
                .besideEnemy(percent(numbers.added(STATUS.formatted("BreakRangedDamage"), DAMAGE)))
                .defendingDefense(points(numbers.added(STATUS.formatted("DefensePosture_1"), DEFENSE)))
                .wounded(wounded())
                .guardShield(guardShield())
                .retreatHealth(percent(numbers.added(EVERY_UNIT, "BattleRetreatDamage")))
                .mostRounds(mostRounds())
                .outlooks(outlooks())
                .computer(difficulties.stream().map(one -> new ByDifficulty(one.name(), one.yourUnits(), one.theirUnits())).toList())
                .build();
    }

    private @Nullable StrikingBack strikingBack() {
        Integer times = points(numbers.added(LAND_UNIT, "RetaliationToken", NOT_ON_A_SHIP));
        Integer percent = percent(numbers.added(LAND_UNIT, "RetaliateDamageModifier", NOT_ON_A_SHIP));
        return times == null || percent == null ? null : new StrikingBack(times, percent);
    }

    private @Nullable Surrounded surrounded() {
        return numbers.ofRule("BattleAbility_Descriptor/BattleAbility_Descriptor_Encirclement.json", DEFENSE, Operation.ADDS_A_SHARE, FOR_EACH_ENEMY)
                .filter(rule -> rule.get(1).signum() == 0)
                .map(rule -> new Surrounded(rule.get(2).intValueExact() + 1, percent(rule.getFirst()))).orElse(null);
    }

    private @Nullable Wounded wounded() {
        return numbers.ofRule("UnitStatusDescriptor_DamagedDebuff/Effect_Status_Unit_Damaged.json", DAMAGE, Operation.TAKES_AWAY, FOR_LOST_HEALTH)
                .map(rule -> new Wounded(percent(rule.get(1)), percent(rule.getFirst().negate()),
                        percent(rule.getFirst().add(rule.get(1).multiply(rule.get(2))).negate()))).orElse(null);
    }

    private @Nullable Integer guardShield() {
        List<Integer> shields = export.sql(SHIELD_OF_A_GUARD).query(Integer.class).list();
        bad.reportIfNone("Shield for an army that guards", shields.stream());
        return shields.size() == 1 ? shields.getFirst() : null;
    }

    private List<ClassBonus> classBonuses() {
        Map<String, List<Ref>> marked = export.sql(MARKS).query(Mark.class).stream()
                .collect(groupingBy(Mark::mark, flatMapping(one -> catalogue.at(one.byClass).stream(), toList())));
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
        return new ClassBonus(percent(damage.orElseThrow()), inOrder(bonuses.stream().map(bonus -> catalogue.page(bonus.byClass))),
                inOrder(against.stream()));
    }

    private static List<Ref> inOrder(Stream<Ref> classes) {
        return classes.distinct().sorted(Ref.BY_NAME).toList();
    }

    /** The game has this number only in words. */
    private @Nullable String mostRounds() {
        Optional<String> rounds = export.sql(ABOUT_A_BATTLE).query(String.class).stream().map(MOST_ROUNDS::matcher).filter(Matcher::find)
                .map(found -> found.group(1)).findFirst();
        bad.reportIfNone("sentence about how many rounds a battle has", rounds.stream());
        return rounds.orElse(null);
    }

    private List<String> outlooks() {
        List<String> outlooks = export.sql(OUTLOOKS).query(String.class).stream().flatMap(text -> texts.plain(text).stream()).toList();
        bad.reportIfNone("name for a battle before it begins", outlooks.stream());
        return outlooks;
    }

    private static @Nullable Integer points(Optional<BigDecimal> number) {
        return number.map(BigDecimal::intValueExact).orElse(null);
    }

    private static @Nullable Integer percent(Optional<BigDecimal> share) {
        return share.map(FightReader::percent).orElse(null);
    }

    private static int percent(BigDecimal share) {
        return share.movePointRight(2).intValueExact();
    }
}
