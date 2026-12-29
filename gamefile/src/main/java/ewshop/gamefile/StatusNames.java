package ewshop.gamefile;

import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.LinkedNames;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * "Applies Vulnerable I to targeted Units": the game writes the name of a status without a link. Which status it means stands in the record of
 * the ability, so a name that the record does not know stays without one. The lines of a class stand together in a record of their own, which
 * says itself whose name it puts into each of them.
 */
final class StatusNames {
    private static final String NAMED = """
            WITH part AS (SELECT path AS ability, path FROM derived_links WHERE field = 'battleEffects'
                    UNION SELECT path, to_path FROM derived_links WHERE field = 'abilityEffects'),
                thing AS (SELECT ability AS path, ability FROM part
                    UNION SELECT skill.from_path, skill.to_path FROM derived_fields kind JOIN edges skill ON skill.from_path = kind.path
                    WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'heroSkill' AND skill.proof = 'proven')
            SELECT DISTINCT thing.path, named.to_path AS status FROM thing JOIN part USING (ability)
            JOIN derived_links named ON named.path = part.path AND named.field = 'battleEffects'
            UNION SELECT class.path, status.path FROM derived_fields class
            JOIN edges line ON line.from_path = class.value ->> '$.mapper' AND line.json_pointer LIKE '/LocalizationLines/%' AND line.proof = 'proven'
            JOIN derived_fields status ON status.field = 'displayText' AND status.value ->> '$.mapper' = line.to_path
            WHERE class.field = 'displayText' AND class.category IN ('UnitClass_BaseClass', 'UnitClass_BaseClass_Hero')
            """;

    private record Named(String path, String status) {}

    private final Map<String, LinkedNames> byThing;

    StatusNames(Export export, Catalogue catalogue) {
        byThing = export.sql(NAMED).query(Named.class).stream()
                .flatMap(named -> catalogue.at(named.status).filter(ref -> ref.kind() == Kind.STATUS).map(ref -> Map.entry(named.path, ref)).stream())
                .collect(groupingBy(Map.Entry::getKey, mapping(Map.Entry::getValue, collectingAndThen(toList(), LinkedNames::new))));
        export.bad().reportIfNone("ability with a status in its record", byThing.keySet().stream());
    }

    List<EffectLine> linkedIn(String path, List<EffectLine> lines) {
        return Optional.ofNullable(byThing.get(path)).map(names -> names.in(lines)).orElse(lines);
    }
}
