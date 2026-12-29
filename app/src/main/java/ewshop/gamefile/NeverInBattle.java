package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;

import ewshop.gamefile.EffectReader.Line;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * What a tooltip promises and no battle ever does. The file marks an effect of an ability with "never" where the game's own test for it cannot
 * come true, or where nobody gets it.
 */
final class NeverInBattle {
    private static final String KINDS = """
            SELECT part.path AS ability, effect.value ->> '$.kind' AS kind,
                   max(one.value ->> '$.never' IS NULL AND effect.value ->> '$.never' IS NULL) AS happens
            FROM derived_links part
            LEFT JOIN derived_fields does ON does.path = part.to_path AND does.field = 'battleEffects'
            LEFT JOIN json_each(does.value, '$.groups') one LEFT JOIN json_each(one.value, '$.effects') effect
            WHERE part.field = 'abilityEffects'
            GROUP BY part.path, kind
            """;

    /**
     * The lines of the game about a kind of effect, by the keys of their texts. For the other kinds nothing says which line is about them, so
     * their lines go only together with the whole tooltip.
     */
    private static final Map<String, Set<String>> LINES = Map.of(
            "extraAction", Set.of("%UnitAbility_Movement_AddAction", "%UnitAbility_Others_OncePerBattle"),
            "refreshSkill", Set.of("%UnitAbility_Others_RefreshSkill"));

    private record Effect(String ability, @Nullable String kind, boolean happens) {}

    private final Map<String, List<Effect>> effects;

    NeverInBattle(Export export) {
        effects = export.sql(KINDS).query(Effect.class).stream().collect(groupingBy(Effect::ability));
        effects.values().removeIf(all -> all.stream().allMatch(Effect::happens));
    }

    Set<String> abilities() {
        return effects.keySet();
    }

    boolean isAllOf(String ability) {
        return effects.get(ability).stream().noneMatch(Effect::happens);
    }

    Line[] leaveOut(String ability, Line[] tooltip) {
        List<String> never = effects.get(ability).stream().filter(effect -> !effect.happens)
                .flatMap(effect -> Stream.ofNullable(effect.kind)).flatMap(kind -> LINES.getOrDefault(kind, Set.of()).stream()).toList();
        return Arrays.stream(tooltip).filter(line -> !never.contains(line.key())).toArray(Line[]::new);
    }
}
