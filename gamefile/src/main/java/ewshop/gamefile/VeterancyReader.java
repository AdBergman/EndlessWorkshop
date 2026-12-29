package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.VeterancyLevel;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import org.jspecify.annotations.Nullable;

/** Reads what a unit gains with each level of veterancy. */
final class VeterancyReader {
    /**
     * The export says what a level does only in lines of text, so the numbers come from the game's own record, which counts in thousandths. An
     * effect has no number here when it is only for some units or depends on something: then the site cannot give one rule for all.
     */
    private static final String EFFECTS = """
            SELECT level.value ->> '$.level' AS level, level.value ->> '$.xp' AS experience,
                effect.value ->> '$.TargetProperty' || ' ' || (effect.value ->> '$.ToTargetOperation') AS change,
                CASE WHEN json_array_length(part.value, '$.Path.PropertyToFollow') = 0 AND json_array_length(part.value, '$.Path.Validations') = 0
                    AND json_array_length(effect.value, '$.RpnOperationStack') = 0 AND json_array_length(effect.value, '$.ConstantStack') = 1
                    THEN effect.value ->> '$.ConstantStack[0].RawValue' END AS thousandths
            FROM derived_fields level
            LEFT JOIN derived_links link ON link.path = level.path AND link.field = level.field
            LEFT JOIN records rule ON rule.path = link.to_path
            LEFT JOIN json_each(rule.json, '$.Effects') part
            LEFT JOIN json_each(part.value, '$.PropertyEffects') effect
            WHERE level.field = 'veterancyLevel'
            """;

    /** What is changed, and how: 4 adds a share of what is there. */
    private static final String HEALTH = "HealthPoints 4";
    /** 0 adds to it. This number is 1 for a unit without any bonus, and multiplies its damage. */
    private static final String DAMAGE = "DamageBonusModifier 0";
    private static final String DEFENSE = "DamageReductionFlat 0";

    private record Effect(@Nullable Integer level, @Nullable Integer experience, @Nullable String change, @Nullable BigDecimal thousandths) {}

    private final Export export;

    VeterancyReader(Export export) {
        export.needs("veterancyLevel");
        this.export = export;
    }

    /** All or nothing: each level counts on those before it. */
    @Nullable List<VeterancyLevel> levels() {
        List<VeterancyLevel> levels = export.bad().leaveOutIfBad("veterancyLevel", "levels of units", this::read).orElse(null);
        if (levels != null) {
            export.bad().reportIfNone("experience for a level of a unit", levels.stream().map(VeterancyLevel::experience).filter(Objects::nonNull));
        }
        return levels;
    }

    private List<VeterancyLevel> read() {
        Map<Integer, List<Effect>> byLevel = export.sql(EFFECTS).query(Effect.class).stream()
                .collect(groupingBy(Effect::level, TreeMap::new, toList()));
        if (byLevel.isEmpty() || !List.copyOf(byLevel.keySet()).equals(IntStream.rangeClosed(1, byLevel.size()).boxed().toList())) {
            throw new IllegalStateException("do not count from 1: " + byLevel.keySet());
        }
        return byLevel.values().stream().map(VeterancyReader::level).toList();
    }

    private static VeterancyLevel level(List<Effect> effects) {
        Effect any = effects.getFirst(); // level and experience belong to the level
        Map<String, BigDecimal> changes = effects.stream().collect(toMap(effect -> String.valueOf(effect.change), effect ->
                Objects.requireNonNull(effect.thousandths, "The site cannot say how much level " + effect.level + " adds to " + effect.change)));
        if (!changes.keySet().equals(Set.of(HEALTH, DAMAGE, DEFENSE))) {
            throw new IllegalStateException("The site cannot say what level " + any.level + " does: " + changes.keySet());
        }
        return new VeterancyLevel(any.level, any.experience, percent(changes.get(HEALTH)), percent(changes.get(DAMAGE)),
                changes.get(DEFENSE).movePointLeft(3).intValueExact());
    }

    private static int percent(BigDecimal thousandths) {
        return thousandths.movePointLeft(1).intValueExact();
    }
}
