package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Ability;
import ewshop.core.Combat;
import ewshop.core.Cost.Purpose;
import ewshop.core.Evolution;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Unit;
import ewshop.core.UnitClass;
import ewshop.core.Units;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the units. This is the only place that knows how the export writes one. */
final class UnitReader {
    private static final String OWN_ABILITIES = """
            SELECT from_path AS unit, to_path AS ability FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '/OwnAbilityReferences/%'
            ORDER BY id
            """;

    private static final String CRITICAL_HIT = "BattleCriticalStrike";
    private static final Pattern PERCENT = Pattern.compile("(\\d+)%");

    private record OwnAbility(String unit, String ability) {}

    private record Stat(String property, BigDecimal value) {}

    private record ClassAbilities(List<Object> abilities) {}

    private record AttackRange(int tiles) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final SourceReader sources;
    private final CostReader costs;
    private final BadRecords bad;
    private final Map<String, Stat[]> stats;
    private final Map<String, AttackRange> ranges;
    private final Map<String, ClassAbilities> classes;
    private final Map<String, Map<String, String>> classLinks;
    private final Map<String, List<String>> ownAbilities;
    private final Map<String, String> parents = new HashMap<>();
    private final Evolution evolution = new Evolution(parents);

    UnitReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.sources = sources;
        costs = new CostReader(export, catalogue);
        bad = export.bad();
        stats = export.field("combatStats", Stat[].class);
        ranges = export.field("attackRange", AttackRange.class);
        classes = export.field("classAbilities", ClassAbilities.class);
        classLinks = export.links("classAbilities");
        ownAbilities = export.sql(OWN_ABILITIES).query(OwnAbility.class).stream()
                .collect(groupingBy(OwnAbility::unit, mapping(OwnAbility::ability, toList())));
        export.links("evolvesFrom").forEach((path, link) -> parents.put(path, link.get("$.unit")));
    }

    Units read(Things things) {
        List<Unit> units = catalogue.all().stream().filter(entry -> entry.listed() && entry.ref().kind() == Kind.UNIT)
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "unit", () -> unit(entry)).stream())
                .sorted(Comparator.comparing(Unit::ref, Ref.BY_NAME)).toList();
        Stream<Thing> classesOfUnits = used(units.stream().map(Unit::unitClass), things);
        Stream<Thing> abilities = used(units.stream().flatMap(unit -> unit.abilities().stream()), things);
        Set<Ref> ofClasses = classes.keySet().stream().flatMap(this::abilitiesOfClass).collect(toSet());
        return new Units(units,
                classesOfUnits.map(one -> new UnitClass(one.ref(), one.effects())).toList(),
                abilities.map(one -> new Ability(one.ref(), one.effects(), ofClasses.contains(one.ref()))).toList(),
                criticalDamage(things));
    }

    /** The game has this number only in words: "deal 150% of the attacking Unit's maximum Damage". */
    private @Nullable Integer criticalDamage(Things things) {
        String words = things.find(CRITICAL_HIT).flatMap(Thing::text).stream().flatMap(List::stream)
                .flatMap(piece -> piece.text().stream()).collect(joining());
        Matcher percent = PERCENT.matcher(words);
        if (percent.find()) {
            return Integer.valueOf(percent.group(1));
        }
        bad.report("The game no longer says how much damage a critical hit deals.");
        return null;
    }

    private static Stream<Thing> used(Stream<Ref> refs, Things things) {
        return refs.distinct().sorted(Ref.BY_NAME).flatMap(ref -> things.find(ref.key()).stream());
    }

    private Unit unit(Catalogue.Entry entry) {
        String path = entry.path();
        Optional<Ref> parent = Optional.ofNullable(parents.get(path)).map(before -> catalogue.at(before).orElseThrow());
        SourceReader.Availability available = sources.of(path);
        return Unit.builder()
                .ref(entry.ref())
                .faction(factions.ownerOf(path))
                .unitClass(catalogue.at(classLinks.get(path).get("$.class")).orElseThrow())
                .tier(evolution.tier(path))
                .evolvesFrom(parent)
                .combat(combat(path))
                .range(ranges.get(path).tiles)
                .upkeep(stat(path, "UnitUpkeep").map(BigDecimal::intValueExact).orElse(null))
                .fromTheStart(evolution.forms(path).stream().allMatch(form -> sources.of(form).fromTheStart()))
                .era(available.era())
                .costs(costs.of(path, parent.isPresent() ? Purpose.UPGRADE : Purpose.RECRUIT, available.era().orElse(0)))
                .abilities(abilities(path))
                .sources(available.ways())
                .lore(texts.read(entry.lore()))
                .build();
    }

    /** Some units name combat values that the game does not have. Then nothing is known, and nothing is 0. */
    private @Nullable Combat combat(String path) {
        if (stat(path, "HealthPoints").isEmpty()) {
            return null;
        }
        return new Combat(whole(path, "HealthPoints"), whole(path, "DamageMin"), whole(path, "DamageMax"), whole(path, "DamageReductionFlat"),
                stat(path, "Focus").orElseThrow().doubleValue(), whole(path, "LandSpeed"));
    }

    private int whole(String path, String property) {
        return stat(path, property).orElseThrow(() -> new IllegalStateException("has health, but no " + property)).intValueExact();
    }

    private Optional<BigDecimal> stat(String path, String property) {
        return Arrays.stream(stats.get(path)).filter(stat -> stat.property.equals(property)).map(Stat::value).findFirst();
    }

    /** Its own first, then those of its class. The game does not list every ability, and neither do we. */
    private List<Ref> abilities(String path) {
        Stream<String> own = ownAbilities.getOrDefault(path, List.of()).stream();
        return Stream.concat(own.flatMap(ability -> catalogue.listedAt(ability).stream()), abilitiesOfClass(path)).distinct().toList();
    }

    private Stream<Ref> abilitiesOfClass(String path) {
        return IntStream.range(0, classes.get(path).abilities.size())
                .mapToObj(index -> classLinks.get(path).get("$.abilities[" + index + "].ability"))
                .flatMap(ability -> catalogue.listedAt(ability).stream());
    }
}
