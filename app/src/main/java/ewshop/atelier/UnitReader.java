package ewshop.atelier;

import static java.util.stream.Collectors.joining;

import ewshop.core.Combat;
import ewshop.core.Cost.Purpose;
import ewshop.core.Evolution;
import ewshop.core.Fight;
import ewshop.core.Fight.BesideEnemy;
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
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;

/** Reads the units. This is the only place that knows how the export writes one. */
final class UnitReader {
    private static final String CRITICAL_HIT = "BattleCriticalStrike";
    private static final Pattern PERCENT = Pattern.compile("(\\d+)%");

    private record Stat(String property, BigDecimal value) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final SourceReader sources;
    private final AbilityReader abilities;
    private final CostReader costs;
    private final VeterancyReader veterancy;
    private final BadRecords bad;
    private final Map<String, Stat[]> stats;
    private final Map<String, String> parents = new HashMap<>();
    private final Evolution evolution = new Evolution(parents);

    UnitReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, CostReader costs,
               AbilityReader abilities) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.sources = sources;
        this.costs = costs;
        this.abilities = abilities;
        veterancy = new VeterancyReader(export);
        bad = export.bad();
        stats = export.field("combatStats", Stat[].class);
        export.links("evolvesFrom").forEach((path, link) -> parents.put(path, link.get("$.unit")));
    }

    Units read(Things things, Fight fight) {
        List<Unit> units = catalogue.listed(Kind.UNIT).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "unit", () -> unit(entry)).stream())
                .sorted(Comparator.comparing(Unit::ref, Ref.BY_NAME)).toList();
        List<UnitClass> classes = things.behind(units.stream().map(Unit::unitClass)).stream()
                .map(one -> new UnitClass(one.ref(), one.effects(), one.neverHappens())).toList();
        Optional.ofNullable(fight.besideEnemy()).ifPresent(rule -> compareWithTheTexts(rule, classes));
        return new Units(units, classes,
                abilities.explain(units.stream().flatMap(unit -> unit.abilities().stream()), things),
                criticalDamage(things), veterancy.levels(), fight);
    }

    /** The page has the number of the rule beside the text of the class. */
    private void compareWithTheTexts(BesideEnemy rule, List<UnitClass> classes) {
        classes.stream().filter(one -> rule.classes().contains(one.ref()))
                .filter(one -> one.effects().stream().noneMatch(line -> line.words().startsWith("Loses " + -rule.damage() + "% ")))
                .forEach(one -> bad.report("The text of " + one.ref().key() + " no longer has the number of the rule for a unit beside an enemy."));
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

    private Unit unit(Catalogue.Entry entry) {
        String path = entry.path();
        Optional<Ref> parent = Optional.ofNullable(parents.get(path)).map(before -> catalogue.at(before).orElseThrow());
        SourceReader.Availability available = sources.of(path);
        return Unit.builder()
                .ref(entry.ref())
                .faction(factions.ownerOf(path))
                .unitClass(abilities.classOf(path))
                .tier(evolution.tier(path))
                .evolvesFrom(parent)
                .combat(combat(path))
                .range(abilities.range(path).orElseThrow())
                .upkeep(stat(path, "UnitUpkeep").map(BigDecimal::intValueExact).orElse(null))
                .fromTheStart(evolution.forms(path).stream().allMatch(form -> sources.of(form).fromTheStart()))
                .era(available.era())
                .costs(costs.of(path, parent.isPresent() ? Purpose.UPGRADE : Purpose.RECRUIT, available.era().orElse(0)))
                .abilities(abilities.of(path))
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
}
