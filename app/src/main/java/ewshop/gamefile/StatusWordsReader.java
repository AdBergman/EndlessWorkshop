package ewshop.gamefile;

import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.gamefile.RuleNumbers.Change;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Stream;

/**
 * Reads what a status does to a unit, in so few words that they fit behind its name. They come from its own effect and never from its tooltip,
 * which a person has written and which can be wrong. Where it takes more to say, there are none.
 */
final class StatusWordsReader {
    private static final String OF_UNITS = "SELECT path FROM derived_fields WHERE field = 'statusScope' AND value ->> '$.receiver' = 'Unit'";
    private static final int MOST_LINES = 2;

    /** By what is left of nothing. The game's line for it reads like a formula: "Movement Points ×0". */
    private static final Map<Set<String>, String> SAID = Map.of(Set.of("LandSpeed"), "cannot move",
            Set.of("LandSpeed", "ActionToken"), "cannot move or act", Set.of("DamageReductionFlat"), "Defense 0");

    /** Some statuses do nothing themselves: a rule of every battle asks for them. This one hurts whoever has the status when a round ends. */
    private static final String HURTS_EACH_ROUND = """
            SELECT asked.value ->> '$.status' AS status, effect.value ->> '$.amount.base' AS share
            FROM derived_fields rule, json_each(rule.value, '$.groups') step, json_each(step.value, '$.onlyIf.conditions') asked,
                json_each(step.value, '$.effects') effect
            WHERE rule.category = 'BattleAbilityDefinition_CommonRules' AND rule.field = 'battleEffects'
                AND step.value ->> '$.event.names[0]' = 'RoundEnd' AND step.value ->> '$.mainTarget.code' = 1
                AND asked.value ->> '$.type' = 'BattleCondition_HasStatus' AND asked.value ->> '$.not' = 0
                AND effect.value ->> '$.kind' = 'trueDamage' AND effect.value ->> '$.receivers.code' = 1
                AND effect.value ->> '$.amount.ofMaxHealth' = 1 AND json_array_length(effect.value, '$.amount.terms') = 0
            """;

    /** Before a hit on whoever has the status, the one that hits is given a critical chance of 100%. */
    private static final String CERTAIN_CRITICAL_HIT = """
            SELECT asked.value ->> '$.status' FROM derived_fields rule
            JOIN json_each(rule.value, '$.groups') step JOIN json_each(step.value, '$.onlyIf.conditions') asked
            JOIN derived_links given ON given.path = rule.path AND given.field = 'battleEffects'
                AND given.place = '$.groups[' || step.key || '].effects[0].records[0].key'
            WHERE rule.category = 'BattleAbilityDefinition_CommonRules' AND rule.field = 'battleEffects'
                AND step.value ->> '$.event.names[0]' = 'PreAttack' AND step.value ->> '$.effects[0].kind' = 'addModifier'
                AND asked.value ->> '$.type' = 'BattleCondition_HasStatus' AND asked.value ->> '$.not' = 0 AND asked.value ->> '$.target.code' = 3
                AND EXISTS (SELECT 1 FROM records effect, json_each(effect.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
                    WHERE effect.path = given.to_path AND change.value ->> '$.TargetProperty' = 'Focus'
                        AND change.value ->> '$.ToTargetOperation' = 0 AND change.value ->> '$.ConstantStack[0].RawValue' >= 1000)
            """;

    private record Hurts(String status, BigDecimal share) {}

    private final Export export;
    private final Catalogue catalogue;
    private final EffectReader effects;
    private final RuleNumbers numbers;

    StatusWordsReader(Export export, Catalogue catalogue, EffectReader effects) {
        export.needs("statusScope", "battleEffects");
        this.export = export;
        this.catalogue = catalogue;
        this.effects = effects;
        numbers = new RuleNumbers(export);
    }

    /** By the key of the status. */
    Map<String, String> read() {
        Set<String> ofUnits = Set.copyOf(export.sql(OF_UNITS).query(String.class).list());
        Map<String, String> byRules = byTheRulesOfBattle();
        var words = new TreeMap<String, String>();
        catalogue.all().stream().filter(entry -> entry.ref().kind() == Kind.STATUS && ofUnits.contains(entry.path())).forEach(entry ->
                Optional.ofNullable(byRules.get(entry.ref().key())).or(() -> ofItsEffect(entry.path()))
                        .ifPresent(said -> words.put(entry.ref().key(), said)));
        export.bad().reportIfNone("status that says what it does in few words", words.values().stream());
        return words;
    }

    private Map<String, String> byTheRulesOfBattle() {
        Map<String, String> hurt = export.sql(HURTS_EACH_ROUND).query(Hurts.class).stream().collect(toMap(Hurts::status,
                one -> "-" + one.share.movePointRight(2).stripTrailingZeros().toPlainString() + "% of its highest Health each Round",
                (first, _) -> first));
        export.bad().reportIfNone("rule about a status that hurts in each round", hurt.keySet().stream());
        Map<String, String> critical = export.sql(CERTAIN_CRITICAL_HIT).query(String.class).stream()
                .collect(toMap(status -> status, _ -> "the next hit is a Critical Strike", (first, _) -> first));
        export.bad().reportIfNone("rule about a status that makes a hit critical", critical.keySet().stream());
        return Stream.of(hurt, critical).flatMap(all -> all.entrySet().stream())
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    /** What it adds stands before what it takes away. */
    private Optional<String> ofItsEffect(String status) {
        List<String> applied = effects.applied(status, "Descriptor");
        List<EffectLine> written = applied.stream().flatMap(effect -> effects.shownBy(effect).stream()).toList();
        if (written.isEmpty()) {
            return Optional.ofNullable(SAID.get(applied.stream().flatMap(effect -> numbers.changes(effect).stream()).filter(Change::leavesNothing)
                    .map(Change::property).collect(toSet())));
        }
        if (effects.linesOf(applied).size() > MOST_LINES) {
            return Optional.empty();
        }
        return Optional.of(Stream.concat(written.stream().filter(line -> !takesAway(line)), written.stream().filter(StatusWordsReader::takesAway))
                .map(EffectLine::words).collect(joining(", ")));
    }

    private static boolean takesAway(EffectLine line) {
        return line.words().startsWith("-");
    }
}
