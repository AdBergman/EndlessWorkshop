package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;

import java.util.Map;

/**
 * Lines of traits that say less than the file knows. They are written by hand beside the effects of the trait. "+1 Corpse" can stand in a record
 * that also names what is counted, and "+1 Population slot" where the effects give one of each kind.
 */
final class TraitLineReader {
    private static final String LINES = """
            WITH line AS MATERIALIZED (
                SELECT trait.path AS trait, trait.value ->> '$.mapper' AS tooltip, line.key AS number,
                       line.value ->> '$.Parameters[0].Parameter' AS amount, line.value ->> '$.Parameters[1].Parameter' AS thing,
                       iif(line.value ->> '$.Key' = '%AddProperty', line.value ->> '$.Parameters[2].Parameter', NULL) AS left_out,
                       line.value ->> '$.Key' = '%AddProperty' AS is_plain
                FROM derived_fields trait JOIN records ON records.path = trait.value ->> '$.mapper',
                    json_each(records.json, '$.LocalizationLines') line
                WHERE trait.field = 'displayText' AND trait.category LIKE 'FactionTrait%'),
            change AS MATERIALIZED (
                SELECT applied.from_path AS trait, effect.path AS effect, word.to_key AS thing,
                       iif(json_array_length(change.value, '$.RpnOperationStack') = 0 AND change.value ->> '$.ToTargetOperation' = 0,
                           change.value ->> '$.ConstantStack[0].RawValue' / 1000.0, NULL) AS amount
                FROM edges applied JOIN records effect ON effect.path = applied.to_path, json_each(effect.json, '$.Effects') part,
                    json_each(part.value, '$.PropertyEffects') change
                LEFT JOIN edges word ON word.from_category = 'PropertyMapperCollection' AND word.from_key = change.value ->> '$.TargetProperty'
                    AND word.json_pointer = '/Localization'
                WHERE applied.json_pointer LIKE '/serializationData/%' AND applied.proof = 'proven'
                    AND applied.from_path IN (SELECT trait FROM line))
            SELECT line.tooltip, line.number, '+' || line.amount || ' ' || thing.text || ' per ' || per.text AS words
            FROM line JOIN texts thing ON thing.text_key = line.thing AND thing.ordinal = 0
                JOIN texts per ON per.text_key = line.left_out AND per.ordinal = 0
            UNION ALL
            SELECT line.tooltip, line.number, '+' || line.amount || ' ' || thing.text
            FROM line JOIN change ON change.trait = line.trait AND change.amount = CAST(line.amount AS REAL)
                JOIN texts thing ON thing.text_key = change.thing AND thing.ordinal = 0
            WHERE line.is_plain AND line.left_out IS NULL
                AND NOT EXISTS (SELECT 1 FROM change known WHERE known.trait = line.trait AND known.thing = line.thing)
                AND NOT EXISTS (SELECT 1 FROM line other WHERE other.trait = line.trait AND other.thing = change.thing)
                AND (SELECT count(DISTINCT one.thing) > 1 AND count(*) = count(DISTINCT one.thing) AND count(*) = total(one.amount = change.amount)
                     FROM change one WHERE one.trait = line.trait AND one.effect = change.effect)
            ORDER BY tooltip, number, words
            """;

    private record Line(String tooltip, int number, String words) {}

    private final Map<String, Map<Integer, String>> right;

    TraitLineReader(Export export, RichText texts) {
        right = export.sql(LINES).query(Line.class).stream().filter(line -> texts.plain(line.words).isPresent()).collect(groupingBy(Line::tooltip,
                groupingBy(Line::number, mapping(line -> texts.plain(line.words).orElseThrow(), joining(", ")))));
        export.bad().reportIfNone("line of a trait that says less than its record", right.keySet().stream());
    }

    /** The whole amounts, by the path of the tooltip and the place of the line in it. */
    Map<String, Map<Integer, String>> wholeAmounts() {
        return right;
    }
}
