package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.core.Active;
import ewshop.core.Ref;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** How an ability is used in a battle, and a hero skill that gives such an ability. What always works is not here. */
final class ActiveReader {
    private static final String USED_IN_BATTLE = """
            WITH used AS (
                SELECT from_path AS ability, to_path AS battle_skill FROM edges
                WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '%BattleSkillReference%')
            SELECT ability AS path, 0 AS learned, battle_skill FROM used
            UNION ALL
            SELECT gives.path, 1, used.battle_skill
            FROM derived_fields kind
            JOIN derived_links gives ON gives.path = kind.path AND gives.field = 'gives'
            JOIN used ON used.ability = gives.to_path
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'heroSkill'
            """;

    /** The tiles, from the one that the skill is used on: each has a direction and a distance. */
    private static final String AREAS = """
            SELECT skill, count(*) AS tiles, max(distance) AS farthest FROM (
                SELECT DISTINCT link.from_path AS skill, tile.value ->> '$.SegmentAngle' AS direction, tile.value ->> '$.SegmentDistance' AS distance
                FROM edges link JOIN records shape ON shape.path = link.to_path, json_each(shape.json, '$.Segments') tile
                WHERE link.proof = 'proven' AND link.json_pointer LIKE '/SkillShapeReference/%')
            GROUP BY skill
            """;

    /** With itself. There are no more at a distance of one. */
    private static final int TILES_AROUND_ONE = 7;

    private static final List<String> ATTRIBUTES = List.of("might", "determination", "intuition", "resilience");

    private record Used(String path, boolean learned, String battleSkill) {}

    private record SkillUse(@Nullable String words) {}

    private record BattleSkillRange(int range, boolean useUnitRange) {}

    private record Area(String skill, int tiles, @Nullable Integer farthest) {}

    private record BattleEffects(List<Group> groups) {}

    private record Group(List<Effect> effects) {}

    private record Effect(@Nullable Amount amount) {}

    private record Amount(@Nullable List<Term> terms) {}

    private record Term(String stat) {}

    private final Map<String, List<String>> used;
    private final Map<String, SkillUse> uses;
    private final Map<String, BattleSkillRange> ranges;
    private final Map<String, Area> areas;
    private final Map<String, List<String>> growth;

    ActiveReader(Export export) {
        List<Used> all = export.sql(USED_IN_BATTLE).query(Used.class).list();
        export.bad().reportIfNone("hero skill that is used in a battle", all.stream().filter(Used::learned));
        used = all.stream().collect(groupingBy(Used::path, mapping(Used::battleSkill, toList())));
        uses = export.field("skillUse", SkillUse.class);
        ranges = export.field("battleSkillRange", BattleSkillRange.class);
        areas = export.sql(AREAS).query(Area.class).stream().collect(toMap(Area::skill, area -> area));
        export.bad().reportIfNone("tiles that a skill hits", areas.values().stream());
        growth = export.field("battleEffects", BattleEffects.class).entrySet().stream()
                .collect(toMap(Map.Entry::getKey, skill -> growsWith(skill.getValue())));
        export.bad().reportIfNone("attribute that a skill grows with", growth.values().stream().flatMap(List::stream));
    }

    private static List<String> growsWith(BattleEffects does) {
        List<String> stats = does.groups.stream().flatMap(group -> group.effects.stream()).flatMap(effect -> Stream.ofNullable(effect.amount))
                .flatMap(amount -> Stream.ofNullable(amount.terms)).flatMap(List::stream).map(Term::stat).toList();
        return ATTRIBUTES.stream().filter(stats::contains).toList();
    }

    Optional<Active> of(String path) {
        List<String> skills = used.getOrDefault(path, List.of());
        if (skills.size() > 1) {
            throw new IllegalStateException("is used in a battle in more than one way");
        }
        return skills.stream().findFirst().map(this::active);
    }

    private Active active(String skill) {
        BattleSkillRange reach = ranges.get(skill);
        Area area = areas.get(skill);
        return new Active(uses.get(skill).words, reach.useUnitRange ? Optional.empty() : Optional.of(reach.range),
                area == null ? null : area.tiles, area != null && area.tiles == TILES_AROUND_ONE && Integer.valueOf(1).equals(area.farthest),
                growth.get(skill));
    }
}
