package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine.Amount;
import ewshop.gamefile.EffectReader.Line;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * Says of what a right amount is: of Shield, of Damage. The export has the amount without it, so this looks up what the rules of the ability
 * change by that amount.
 */
final class AmountNouns {
    /** What a skill does in a battle, with its amount, and the numbers that an ability changes all the time. */
    private static final String CHANGES = """
            SELECT part.path AS ability, effect.value ->> '$.kind' AS what, effect.value ->> '$.amount.plain' AS amount
            FROM derived_links part
            JOIN derived_fields does ON does.path = part.to_path AND does.field = 'battleEffects'
            JOIN json_each(does.value, '$.groups') step JOIN json_each(step.value, '$.effects') effect
            WHERE part.field = 'abilityEffects' AND amount IS NOT NULL
            UNION ALL
            SELECT link.from_path, effect.value ->> '$.TargetProperty', NULL
            FROM derived_fields wrong
            JOIN edges link ON link.from_path = wrong.path AND link.proof = 'proven' AND link.json_pointer LIKE '/DescriptorReferences/%'
            JOIN records rule ON rule.path = link.to_path
            JOIN json_each(rule.json, '$.Effects') part JOIN json_each(part.value, '$.PropertyEffects') effect
            WHERE wrong.field = 'tooltipAmounts'
            """;

    private static final Map<String, String> NOUNS = Map.of(
            "damage", "Damage", "trueDamage", "Damage", "shield", "Shield", "heal", "Health",
            "DamageBonusFlat", "Damage", "DamageReductionFlat", "Defense", "ExperienceGainMultiplier", "Experience",
            "FortificationBreachPerTurn", "Fortification damage");

    /** Behind it stands the right thing, where the tooltip names a wrong one. */
    private static final String AS = ", as ";

    /** @param amount null for what is changed all the time */
    private record Change(String ability, String what, @Nullable String amount) {}

    private final BadRecords bad;
    private final Map<String, List<Change>> changes;

    AmountNouns(Export export) {
        export.needs("abilityEffects", "battleEffects");
        bad = export.bad();
        changes = export.sql(CHANGES).query(Change.class).stream().collect(groupingBy(Change::ability));
    }

    Line[] name(String ability, Line[] lines) {
        return Arrays.stream(lines).map(line -> line.really() == null ? line : line.saying(line.text(), named(ability, line, line.really().amount())))
                .toArray(Line[]::new);
    }

    private Amount named(String ability, Line line, String said) {
        String amount = said.split(AS, 2)[0];
        boolean isASentence = !Character.isDigit(amount.charAt(0));
        if (isASentence) {
            return new Amount(Optional.empty(), said);
        }
        Set<String> nouns = nouns(ability, amount);
        if (nouns.isEmpty()) {
            nouns = nouns(ability, null);
        }
        if (nouns.size() > 1 && !said.contains(AS)) { // then the tooltip names the right one, and shows its icon
            nouns.removeIf(noun -> !line.text().contains("[" + noun + "]"));
        }
        Optional<String> noun = nouns.stream().filter(NOUNS::containsValue).findFirst();
        if (nouns.size() != 1 || noun.isEmpty()) {
            bad.report("The site cannot say of what the right amount of " + ability + " is: " + said);
            return new Amount(Optional.empty(), said);
        }
        return new Amount(noun, amount);
    }

    /** @param amount null for what is changed all the time */
    private Set<String> nouns(String ability, @Nullable String amount) {
        return changes.getOrDefault(ability, List.of()).stream().filter(change -> Objects.equals(change.amount, amount))
                .map(change -> NOUNS.getOrDefault(change.what, change.what)).collect(toSet());
    }
}
