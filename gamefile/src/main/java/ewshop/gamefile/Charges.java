package ewshop.gamefile;

import ewshop.gamefile.EffectReader.Line;
import java.util.List;
import java.util.Objects;
import java.util.OptionalInt;
import java.util.Set;
import java.util.stream.IntStream;

/**
 * Whoever has moved far enough takes the Retaliation from its target. The texts of the classes that do it say something else: that of Cavalry
 * promises a higher Critical Chance, and the other one only names the status.
 */
final class Charges {
    /** All that a class does in a battle counts for the last column: whether anything of it changes the Critical Chance. */
    private static final String CHARGES = """
            WITH given AS (
                SELECT DISTINCT class.to_path AS by_class, part.to_path AS rule, ability.path LIKE 'UnitDefinition%' AS of_units
                FROM derived_links ability
                JOIN derived_links class ON class.path = ability.path AND class.field = 'classAbilities' AND class.place = '$.class'
                JOIN derived_links part ON part.path = ability.to_path AND part.field = 'abilityEffects'
                WHERE ability.field = 'classAbilities' AND ability.place LIKE '%.ability' AND part.to_path LIKE 'BattleAbilityDefinition_Class/%')
            SELECT given.by_class, given.of_units, asked.value ->> '$.value' AS tiles, status.to_path AS status,
                EXISTS (SELECT 1 FROM given other JOIN derived_links effect ON effect.path = other.rule AND effect.field = 'battleEffects'
                    LEFT JOIN edges own ON own.from_path = effect.to_path AND own.json_pointer = '/Descriptor/serializableElementName'
                    JOIN edges change ON change.from_path IN (effect.to_path, own.to_path) AND change.to_key = 'Focus'
                    WHERE other.by_class = given.by_class) AS critical
            FROM given JOIN derived_fields does ON does.path = given.rule AND does.field = 'battleEffects'
            JOIN json_each(does.value, '$.groups') step
            JOIN json_each(step.value, '$.onlyIf.conditions') asked ON asked.value ->> '$.propertyName' = 'TileCount'
                AND asked.value ->> '$.comparison' = 'greaterOrEqual' AND tiles IS NOT NULL
            JOIN derived_links status ON status.path = given.rule AND status.field = 'battleEffects'
                AND status.place = '$.groups[' || step.key || '].effects[0].records[0].key'
            WHERE step.value ->> '$.effects[0].kind' = 'addStatus' AND EXISTS (
                SELECT 1 FROM json_each(does.value, '$.groups') other, json_each(other.value, '$.effects') effect
                WHERE effect.value ->> '$.kind' = 'setRetaliation' AND effect.value ->> '$.number' = 0)
            """;

    private static final String HEADING = "%UnitAbility_TriggerPassive_AttackAfterMove";
    private static final String CRITICAL_CHANCE = "%UnitAbility_Focus_NoCondition";
    private static final String STATUS_ON_ITSELF = "%UnitAbility_Status_Itself";

    /**
     * @param ofUnits  a class of Heroes has a record of its own
     * @param critical it does change the Critical Chance
     */
    record Charge(String byClass, boolean ofUnits, int tiles, String status, boolean critical) {
        /** Where its text has the line that does not say what the charge does. */
        OptionalInt wrongLine(Line[] text) {
            return IntStream.range(1, critical ? 0 : text.length)
                    .filter(place -> text[place - 1].key().equals(HEADING)
                            && Objects.requireNonNullElse(text[place - 1].text(), "").contains("at least " + tiles + " ")
                            && Set.of(CRITICAL_CHANCE, STATUS_ON_ITSELF).contains(text[place].key())).findFirst();
        }
    }

    private Charges() {}

    static List<Charge> in(Export export) {
        return export.sql(CHARGES).query(Charge.class).list();
    }

    static boolean promisesCriticalChance(Line line) {
        return line.key().equals(CRITICAL_CHANCE);
    }
}
