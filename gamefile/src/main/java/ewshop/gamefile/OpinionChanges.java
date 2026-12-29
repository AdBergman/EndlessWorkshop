package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.domain.Treaty.OpinionChange;
import ewshop.domain.Treaty.Whose;
import java.util.List;
import java.util.Map;

/**
 * What the treaties do to public opinion. Some name the change themselves. For the others the game waits until two empires have signed it, or
 * until somebody sends a Compliment, sends a Warning or begins a war without a reason.
 */
final class OpinionChanges {
    private static final String CHANGES = """
            WITH status AS MATERIALIZED (
                SELECT lasts.path, lasts.value ->> '$.turns' AS turns, change.value ->> '$.ConstantStack[0].RawValue' / 1000 AS change
                FROM derived_fields lasts
                JOIN edges described ON described.from_path = lasts.path AND described.proof = 'proven'
                    AND described.json_pointer = '/Descriptor/serializableElementName'
                JOIN records effect ON effect.path = described.to_path, json_each(effect.json, '$.Effects') part,
                    json_each(part.value, '$.PropertyEffects') change
                WHERE lasts.field = 'statusDuration' AND lasts.category = 'PublicOpinionStatusDefinition' AND turns IS NOT NULL
                    AND change.value ->> '$.TargetProperty' IN ('PublicOpinionOfOtherGain', 'PublicOpinionOfOtherLoss')),
            event AS MATERIALIZED (
                SELECT records.path, sent.treaty, records.json
                FROM (SELECT 'ComplimentSent' AS name, 'Declaration_Compliment' AS treaty
                      UNION ALL SELECT 'InsultSent', 'Declaration_Insult'
                      UNION ALL SELECT 'UnjustifiedWarStarted', 'Declaration_UnjustifiedWar') sent
                JOIN records ON records.category = 'PublicOpinionEffectEventDefinition'
                    AND records.json LIKE '%"Amplitude.Mercury.Simulation.SimulationEvent_' || sent.name || ',%')
            SELECT names.from_path AS treaty, 'theirs' AS whose, names.json_pointer LIKE '/OtherCancelled%' AS revoked, 1 AS least, change, turns
            FROM edges names JOIN status ON status.path = names.to_path
            WHERE names.proof = 'proven'
                AND (names.json_pointer LIKE '/OtherAcceptedTreatyStatus/%' OR names.json_pointer LIKE '/OtherCancelledTreatyStatus/%')
            UNION ALL
            SELECT max(treaty.path), 'both', 0, 1, change, turns
            FROM edges names JOIN status ON status.path = names.to_path
            JOIN edges about ON about.from_path = names.from_path AND about.proof = 'proven'
            JOIN derived_fields treaty ON treaty.path = about.to_path AND treaty.field = 'treatyPrice'
            WHERE names.proof = 'proven' AND names.from_category = 'PublicOpinionEffectEventDefinition'
            GROUP BY names.from_path, status.path HAVING count(DISTINCT treaty.path) = 1 AND count(DISTINCT names.json_pointer) = 2
            UNION ALL
            SELECT treaty.path, iif(step.value IS NULL, 'others', 'both'), 0, coalesce(step.value ->> '$.Value', 1), change, turns
            FROM event JOIN derived_fields treaty ON treaty.key = event.treaty AND treaty.field = 'treatyPrice'
            JOIN edges names ON names.from_path = event.path AND names.proof = 'proven' AND names.json_pointer NOT LIKE '/LastLevel%'
            JOIN status ON status.path = names.to_path
            LEFT JOIN json_each(event.json, '$.StatusFromValues') step ON names.json_pointer LIKE '/StatusFromValues/' || step.key || '/%'
            ORDER BY treaty, revoked, whose DESC, least
            """;

    private record Row(String treaty, String whose, boolean revoked, int least, int change, int turns) {
        OpinionChange said() {
            return new OpinionChange(Json.word(Whose.values(), whose), revoked, least, change, turns);
        }
    }

    private final Map<String, List<OpinionChange>> byTreaty;

    OpinionChanges(Export export) {
        List<Row> rows = export.sql(CHANGES).query(Row.class).list();
        for (Whose whose : Whose.values()) {
            export.bad().reportIfNone("treaty that changes public opinion (" + whose + ")", rows.stream().filter(row -> row.whose.equals(whose.toString())));
        }
        byTreaty = rows.stream().collect(groupingBy(Row::treaty, mapping(Row::said, toList())));
    }

    List<OpinionChange> of(String treaty) {
        return byTreaty.getOrDefault(treaty, List.of());
    }
}
