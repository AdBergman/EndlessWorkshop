package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Ability;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Things;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** The class of a unit or a hero, its abilities, and how far it reaches. The game does not print every ability on a Unit, and neither do we. */
final class AbilityReader {
    private static final String OWN_ABILITIES = """
            SELECT from_path AS unit, to_path AS ability FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '/OwnAbilityReferences/%'
            ORDER BY id
            """;

    /** They say "Can target an enemy Unit in a 4-Tile radius", and all that is behind it is the number 4. */
    private static final String ONLY_A_RANGE = """
            SELECT ability.from_path FROM edges ability JOIN records rule ON rule.path = ability.to_path,
                json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') effect
            WHERE ability.from_category = 'UnitAbility' AND ability.json_pointer LIKE '/DescriptorReferences/%' AND ability.proof = 'proven'
                AND NOT EXISTS (SELECT 1 FROM edges other WHERE other.from_path = ability.from_path AND other.proof = 'proven'
                    AND other.json_pointer LIKE '/Battle%Reference/%')
            GROUP BY ability.from_path HAVING min(effect.value ->> '$.TargetProperty' = 'AttackRange')
            """;

    private static final String NOT_ON_A_UNIT = "SELECT path FROM derived_fields WHERE field = 'visibility' AND value ->> '$.notListed'";

    private record OwnAbility(String unit, String ability) {}

    private record ClassAbilities(List<Object> abilities) {}

    private record AttackRange(int tiles) {}

    private final Catalogue catalogue;
    private final Map<String, ClassAbilities> classes;
    private final Map<String, Map<String, String>> classLinks;
    private final Map<String, List<String>> own;
    private final Map<String, AttackRange> ranges;
    private final Set<String> onlyARange;
    private final Set<String> notOnAUnit;
    private final ActiveReader actives;
    private final Map<Ref, String> paths;
    private final BadRecords bad;

    AbilityReader(Export export, Catalogue catalogue, ActiveReader actives) {
        this.catalogue = catalogue;
        this.actives = actives;
        bad = export.bad();
        classes = export.field("classAbilities", ClassAbilities.class);
        classLinks = export.links("classAbilities");
        own = export.sql(OWN_ABILITIES).query(OwnAbility.class).stream()
                .collect(groupingBy(OwnAbility::unit, mapping(OwnAbility::ability, toList())));
        bad.reportIfNone("ability of its own for a unit", own.values().stream());
        ranges = export.field("attackRange", AttackRange.class);
        onlyARange = Set.copyOf(export.sql(ONLY_A_RANGE).query(String.class).list());
        notOnAUnit = Set.copyOf(export.sql(NOT_ON_A_UNIT).query(String.class).list());
        paths = catalogue.listed(Kind.ABILITY).stream().collect(toMap(Catalogue.Entry::ref, Catalogue.Entry::path, (first, _) -> first));
    }

    Ref classOf(String path) {
        return catalogue.page(classLinks.get(path).get("$.class"));
    }

    /** In tiles. An item has one too, if it is a weapon to shoot with. */
    Optional<Integer> range(String path) {
        return Optional.ofNullable(ranges.get(path)).map(AttackRange::tiles);
    }

    /** Whoever knows the range learns nothing more from this ability. */
    boolean isOnlyARange(String ability) {
        return onlyARange.contains(ability);
    }

    /** Its own first, then those of its class. */
    List<Ref> of(String path) {
        Stream<String> ofItsOwn = own.getOrDefault(path, List.of()).stream();
        return Stream.concat(ofItsOwn.flatMap(this::shown), ofClass(path)).distinct().toList();
    }

    private Stream<Ref> ofClass(String path) {
        return IntStream.range(0, classes.get(path).abilities.size())
                .mapToObj(index -> classLinks.getOrDefault(path, Map.of()).get("$.abilities[" + index + "].ability"))
                .flatMap(this::shown);
    }

    private Stream<Ref> shown(@Nullable String ability) {
        return ability == null || notOnAUnit.contains(ability) ? Stream.empty() : catalogue.listedAt(ability).stream();
    }

    /** What these abilities do, each once. */
    List<Ability> explain(Stream<Ref> abilities, Things things) {
        Set<Ref> ofClasses = classes.keySet().stream().flatMap(this::ofClass).collect(toSet());
        return things.behind(abilities).stream().flatMap(one -> bad.leaveOutIfBad(one.ref().key(), "ability", () -> new Ability(one.ref(),
                one.effects(), one.neverHappens(), ofClasses.contains(one.ref()), actives.of(paths.get(one.ref())))).stream()).toList();
    }
}
