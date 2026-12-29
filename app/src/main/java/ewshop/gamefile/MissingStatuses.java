package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.gamefile.EffectReader.Line;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** "Applies Slowed I", says a tooltip, and no effect of the ability adds that status. People write tooltips by hand. */
final class MissingStatuses {
    /** What an ability adds in a battle, and what it adds when something happens that it waits for. */
    private static final String ADDED = """
            SELECT part.path AS ability, name.title AS status
            FROM derived_links part
            JOIN derived_fields does ON does.path = part.to_path AND does.field = 'battleEffects'
            JOIN json_each(does.value, '$.groups') one JOIN json_each(one.value, '$.effects') effect
            JOIN derived_links given ON given.path = does.path AND given.field = 'battleEffects'
                AND given.place LIKE '$.groups[' || one.key || '].effects[' || effect.key || '].records[%'
            JOIN names name ON name.path = given.to_path
            WHERE part.field = 'abilityEffects' AND effect.value ->> '$.kind' = 'addStatus' AND name.title IS NOT NULL
            UNION
            SELECT holder.from_path, name.title
            FROM edges holder JOIN edges status ON status.from_path = holder.to_path JOIN names name ON name.path = status.to_path
            WHERE holder.proof = 'proven' AND status.proof = 'proven' AND holder.to_category LIKE 'UnitAbility%Event%' AND name.kind = 'status'
                AND name.title IS NOT NULL
            """;

    /** One ability of a class of units describes the whole class: "Cavalry" says what Cavalry Charge does. */
    private static final String SAME_CLASS = """
            SELECT one.to_path AS ability, other.to_path AS beside
            FROM edges one JOIN edges other ON other.from_path = one.from_path
            WHERE one.from_category LIKE 'UnitClass_BaseClass%' AND one.json_pointer LIKE '/OwnAbilityReferences/%' AND one.proof = 'proven'
                AND other.json_pointer LIKE '/OwnAbilityReferences/%' AND other.proof = 'proven'
            """;

    /** Those that something gives. Nobody can meet another one, so its text stands as it is. */
    private static final String ABILITIES = """
            SELECT path FROM derived_fields kind WHERE field = 'recordKind' AND value ->> '$.kind' = 'ability' AND EXISTS (
                SELECT 1 FROM edges WHERE to_path = kind.path AND from_path <> to_path AND proof = 'proven'
                    AND from_category NOT LIKE 'StaticDataTooltipDefinition%' AND from_category NOT LIKE '%UIMappers%')
            """;
    private static final String STATUSES = "SELECT DISTINCT title FROM names WHERE kind = 'status' AND title IS NOT NULL";
    /** "Applies Slowed I to targeted Units". */
    private static final Pattern APPLIES = Pattern.compile("^(?:\\[DoubleArrow])?[\\s\\u00a0]*Applies (.+?)(?: to .+)?$");

    private record Added(String ability, String status) {}

    private record Beside(String ability, String beside) {}

    private final List<String> abilities;
    private final Set<String> statuses;
    private final Map<String, Set<String>> added;
    private final Map<String, Set<String>> sameClass;

    MissingStatuses(Export export) {
        abilities = export.sql(ABILITIES).query(String.class).list();
        statuses = Set.copyOf(export.sql(STATUSES).query(String.class).list());
        added = export.sql(ADDED).query(Added.class).stream().collect(groupingBy(Added::ability, mapping(Added::status, toSet())));
        sameClass = export.sql(SAME_CLASS).query(Beside.class).stream().collect(groupingBy(Beside::ability, mapping(Beside::beside, toSet())));
    }

    /** The lines that promise a status in vain, by ability. */
    Map<String, Set<Line>> namedBy(Function<String, Line[]> tooltips) {
        return abilities.stream().map(ability -> Map.entry(ability, Stream.of(tooltips.apply(ability)).filter(line -> isInVain(ability, line)).collect(toSet())))
                .filter(one -> !one.getValue().isEmpty()).collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private boolean isInVain(String ability, Line line) {
        var applies = APPLIES.matcher(line.text() == null ? "" : line.text());
        return line.state().equals("rendered") && applies.matches() && statuses.contains(applies.group(1))
                && Stream.concat(Stream.of(ability), sameClass.getOrDefault(ability, Set.of()).stream())
                        .noneMatch(one -> added.getOrDefault(one, Set.of()).contains(applies.group(1)));
    }
}
