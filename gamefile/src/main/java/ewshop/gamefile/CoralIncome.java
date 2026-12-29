package ewshop.gamefile;

import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.domain.EffectLine.Amount;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * What the treaties about Coral bring. The game's lines for them say too little: "+2 Share Coral Exploitation" names the treaty instead of what
 * it gives, and "-5 Dust per Coral" does not say who loses it. The records say both.
 */
final class CoralIncome {
    /**
     * A treaty has a list of effects for each of the two empires, and in both of them the empire of that list is called the initiator. A record
     * adds to the empire itself, to the other one, or to a number that the relation between the two passes on to the empire itself.
     */
    private static final String AMOUNTS = """
            WITH change AS MATERIALIZED (
                SELECT effect.path, effect.category, part.value ->> '$.Path.PropertyToFollow[0]' AS follows,
                       change.value ->> '$.TargetProperty' AS target, change.value ->> '$.PropertyLocalName[0]' AS source,
                       json_array_length(change.value, '$.RpnOperationStack') AS steps,
                       iif(change.value ->> '$.ToTargetOperation' = 1, '−', '+') AS sign,
                       change.value ->> '$.ConstantStack[0].RawValue' / 1000.0 AS amount, change.key AS place
                FROM records effect, json_each(effect.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
                WHERE effect.category IN ('TreatyDescriptorDefinition', 'DiplomacyDescriptor') AND change.value ->> '$.ToTargetOperation' IN (0, 1))
            SELECT treaty.path AS treaty, change.sign, change.amount, texts.text AS yield,
                   iif((list.value ->> '$.list' LIKE 'Other%') = (change.follows IS 'OtherEmpire'), 'you', 'the other empire') AS receiver
            FROM derived_fields treaty, json_each(treaty.value) list, json_each(list.value, '$.effects') effect
            JOIN derived_links link ON link.path = treaty.path AND link.field = 'gives'
                AND link.place LIKE '$[' || list.key || '].effects[' || effect.key || '].records[%'
            JOIN change ON change.path = link.to_path AND change.source = 'CoralExploitedByNonAspectCount' AND change.steps = 3
            LEFT JOIN change passed ON passed.source = change.target AND passed.category = 'DiplomacyDescriptor' AND passed.steps = 1
            JOIN edges word ON word.from_category = 'PropertyMapperCollection' AND word.from_key = coalesce(passed.target, change.target)
                AND word.json_pointer = '/Localization' AND word.proof = 'proven'
            JOIN texts ON texts.text_key = word.to_key AND texts.ordinal = 0
            WHERE treaty.field = 'gives' AND treaty.path IN (SELECT path FROM derived_fields WHERE field = 'treatyPrice')
            ORDER BY treaty, receiver DESC, change.place
            """;

    /** A trait or a technology of one of the two empires. */
    private static final String RAISES = """
            WITH wanted AS MATERIALIZED (
                SELECT DISTINCT treaty.path AS treaty, change.value ->> '$.PropertyLocalName[0]' AS bonus
                FROM derived_fields treaty
                JOIN derived_links link ON link.path = treaty.path AND link.field = 'gives'
                JOIN records effect ON effect.path = link.to_path, json_each(effect.json, '$.Effects') part,
                    json_each(part.value, '$.PropertyEffects') change
                WHERE treaty.field = 'treatyPrice' AND change.value ->> '$.ToTargetOperation' = 4),
            extra AS MATERIALIZED (
                SELECT effect.path, change.value ->> '$.TargetProperty' AS bonus, change.value ->> '$.ConstantStack[0].RawValue' / 10 AS percent
                FROM records effect, json_each(effect.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
                WHERE effect.category LIKE 'FactionTrait%Descriptors')
            SELECT wanted.treaty, giver.from_path AS giver, extra.percent
            FROM wanted JOIN extra ON extra.bonus = wanted.bonus
            JOIN edges giver ON giver.to_path = extra.path AND giver.proof = 'proven'
            ORDER BY treaty, percent, giver
            """;

    private record Row(String treaty, String sign, BigDecimal amount, String yield, String receiver) {}

    record Raise(String treaty, String giver, int percent) {}

    private final Map<String, Amount> amounts;
    private final Map<String, List<Raise>> raises;

    CoralIncome(Export export, RichText texts) {
        amounts = export.sql(AMOUNTS).query(Row.class).stream()
                .collect(groupingBy(Row::treaty, collectingAndThen(toList(), rows -> inWords(rows, texts))));
        raises = export.sql(RAISES).query(Raise.class).stream().collect(groupingBy(Raise::treaty));
        export.bad().reportIfNone("treaty that brings something for Coral", amounts.values().stream());
        export.bad().reportIfNone("trait that raises what a treaty brings", raises.values().stream());
    }

    /** "+5 Dust for you and −5 Dust for the other empire per Coral that the non-Aspect empire exploits" */
    private static Amount inWords(List<Row> rows, RichText texts) {
        Map<String, String> byReceiver = rows.stream().collect(groupingBy(Row::receiver, LinkedHashMap::new, mapping(row ->
                row.sign + row.amount.stripTrailingZeros().toPlainString() + " " + texts.plain(row.yield).orElseThrow(), joining(" and "))));
        boolean isTheSame = byReceiver.size() == 2 && byReceiver.values().stream().distinct().count() == 1;
        String received = isTheSame ? byReceiver.values().iterator().next() + " for each of you"
                : byReceiver.entrySet().stream().map(one -> one.getValue() + " for " + one.getKey()).collect(joining(" and "));
        return new Amount(Optional.empty(), received + " per Coral that the non-Aspect empire exploits");
    }

    Optional<Amount> of(String treaty) {
        return Optional.ofNullable(amounts.get(treaty));
    }

    List<Raise> raisesOf(String treaty) {
        return raises.getOrDefault(treaty, List.of());
    }
}
