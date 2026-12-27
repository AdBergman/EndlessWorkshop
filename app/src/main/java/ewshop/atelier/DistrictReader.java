package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Building;
import ewshop.core.District;
import ewshop.core.District.Level;
import ewshop.core.District.Neighbours;
import ewshop.core.District.Rule;
import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Ref;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the Districts. In the export each level is a District of its own; here the higher ones belong to the first. */
final class DistrictReader {
    private static final String OWN = "OwnDescriptorReferences";
    private static final String NEIGHBOURS = "OwnSynergyReferences";
    private static final String PRICES = "CostModifierOnSettlement";

    /**
     * What each faction needs for the next level. A faction without an entry never gets there. The next level also has a gate of its own:
     * both must be open.
     */
    private static final String STEPS = """
            SELECT level.path, next.to_path AS next, name.title AS name, faction.key AS faction,
                   need.value ->> '$.amount' AS amount, neighbour.to_path AS neighbour
            FROM derived_fields level
            JOIN derived_links next ON next.path = level.path AND next.field = 'levelUp' AND next.place = '$.next'
            JOIN json_each(level.value, '$.factions') faction
            JOIN json_each(level.value, '$.entries') need ON need.key = faction.value
            LEFT JOIN derived_links neighbour ON neighbour.path = level.path AND neighbour.field = 'levelUp'
                AND neighbour.place = '$.entries[' || need.key || '].neighbour'
            LEFT JOIN derived_fields gate ON gate.path = next.to_path AND gate.field = 'factionGate'
            LEFT JOIN names name ON name.path = next.to_path
            WHERE level.field = 'levelUp' AND level.value ->> '$.possible'
              AND (gate.value ->> ('$.factions.' || faction.key)) IS NOT 0
            ORDER BY level.path, faction.key
            """;

    private static final String RAISES_ITS_OWN_PRICE = """
            SELECT change.path, modifier.to_path AS modifier
            FROM derived_fields change
            JOIN json_each(change.value) one
            JOIN derived_links modifier ON modifier.path = change.path AND modifier.field = 'priceChanges'
                AND modifier.place = '$[' || one.key || '].modifier'
            WHERE change.field = 'priceChanges' AND one.value ->> '$.ofItself'
            """;

    private record Step(String path, String next, @Nullable String name, String faction, String amount, @Nullable String neighbour) {}

    private record PriceChange(String path, String modifier) {}

    /** @param sentence the game's own; without one the words are Atelier's */
    private record Condition(String rule, @Nullable String sentence, @Nullable String words) {
        @Nullable String text() {
            return sentence != null ? sentence : words;
        }
    }

    private record Gate(@Nullable String words) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final EffectReader effects;
    private final BuildingReader buildings;
    private final BadRecords bad;
    private final Set<String> higherLevels;
    private final Map<String, List<Step>> steps;
    private final Map<String, Set<String>> ownPrice;
    private final Map<String, Condition[]> placement;
    private final Map<String, Gate> gates;

    DistrictReader(Export export, Catalogue catalogue, RichText texts, Factions factions, EffectReader effects, BuildingReader buildings) {
        export.needs("priceChanges");
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.effects = effects;
        this.buildings = buildings;
        bad = export.bad();
        higherLevels = export.links("levelUp").values().stream().flatMap(links -> Stream.ofNullable(links.get("$.next"))).collect(toSet());
        steps = export.sql(STEPS).query(Step.class).stream().collect(groupingBy(Step::path));
        ownPrice = export.sql(RAISES_ITS_OWN_PRICE).query(PriceChange.class).stream()
                .collect(groupingBy(PriceChange::path, mapping(PriceChange::modifier, toSet())));
        placement = export.field("placement", Condition[].class);
        gates = export.field("factionGate", Gate.class);
    }

    List<District> read() {
        return catalogue.all().stream()
                .filter(entry -> entry.listed() && entry.ref().kind() == Kind.DISTRICT && !higherLevels.contains(entry.path()))
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "district", () -> district(entry)).stream())
                .sorted(comparing(district -> district.building().ref(), Ref.BY_NAME)).toList();
    }

    private District district(Catalogue.Entry entry) {
        String path = entry.path();
        Set<String> ownPrice = this.ownPrice.getOrDefault(path, Set.of());
        List<EffectLine> neighbours = effects.linesOf(effects.applied(path, NEIGHBOURS));
        Building building = buildings.building(entry, effects(path, ownPrice), neighbours);
        return new District(building, Optional.ofNullable(gates.get(path)).map(Gate::words), neighbours, effects.linesOf(ownPrice),
                placement(path), levels(path, building.onlyFor()));
    }

    /** The Holy Oculum says how it changes the price of another District on the change, and once more on a record of its own. */
    private List<EffectLine> effects(String path, Set<String> ownPrice) {
        List<EffectLine> own = effects.linesOf(effects.applied(path, OWN));
        List<String> said = own.stream().map(EffectLine::words).toList();
        List<String> otherPrices = effects.applied(path, PRICES).stream().filter(not(ownPrice::contains)).toList();
        return Stream.concat(own.stream(), effects.linesOf(otherPrices).stream().filter(line -> !said.contains(line.words()))).toList();
    }

    /** The game asks nothing under the rule "none", unless there are words for it. */
    private List<Rule> placement(String path) {
        return Arrays.stream(placement.getOrDefault(path, new Condition[0]))
                .filter(one -> !one.rule.equals("none") || one.text() != null)
                .map(one -> new Rule(texts.read(one.text()).orElse(null))).toList();
    }

    /** Who does not reach a level does not reach the next one either, whatever the file says about that one. */
    private List<Level> levels(String path, List<Ref> onlyFor) {
        var levels = new ArrayList<Level>();
        List<String> who = onlyFor.isEmpty() ? factions.major() : onlyFor.stream().map(Ref::key).toList();
        List<Step> next = stepsFrom(path, who);
        while (!next.isEmpty()) {
            levels.add(level(levels.size() + 2, next));
            next = stepsFrom(next.getFirst().next, next.stream().map(Step::faction).toList());
        }
        return levels;
    }

    private List<Step> stepsFrom(String path, List<String> who) {
        return steps.getOrDefault(path, List.of()).stream().filter(step -> who.contains(step.faction)).toList();
    }

    private Level level(int number, List<Step> steps) {
        Step any = steps.getFirst();
        return new Level(number, texts.plain(any.name).orElse(null), needs(steps), effects.linesOf(addedBy(any)));
    }

    /** By their records and not by their words: a level can give the same once more, and says so in the same words. */
    private List<String> addedBy(Step step) {
        List<String> below = effects.applied(step.path, OWN, NEIGHBOURS);
        return effects.applied(step.next, OWN, NEIGHBOURS).stream().filter(not(below::contains)).toList();
    }

    private List<Neighbours> needs(List<Step> steps) {
        record Need(int amount, Optional<Ref> of) {}
        Map<Need, List<String>> needs = steps.stream().collect(groupingBy(
                step -> new Need(new BigDecimal(step.amount).intValueExact(), Optional.ofNullable(step.neighbour).flatMap(catalogue::at)),
                LinkedHashMap::new, mapping(Step::faction, toList())));
        return needs.entrySet().stream()
                .map(need -> new Neighbours(need.getKey().amount, need.getKey().of, factions.onlyFor(need.getValue()))).toList();
    }
}
