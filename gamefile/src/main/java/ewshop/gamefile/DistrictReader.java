package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Building;
import ewshop.domain.Cities.LevelWeight;
import ewshop.domain.Cities.NamedDistrict;
import ewshop.domain.District;
import ewshop.domain.District.Level;
import ewshop.domain.District.Neighbours;
import ewshop.domain.District.Rule;
import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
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
    private static final String VILLAGE = "VillageDescriptorReferences";
    private static final String NEIGHBOURS = "OwnSynergyReferences";
    private static final String PRICES = "CostModifierOnSettlement";

    /** The game calls its lines that tell how to level up by this word. They say so once more, and give nothing. */
    private static final String LEVEL_UP = "GameDistrictLevel";
    private static final String DOUBT = "Not certain: the game's data does not say who can have the level.";

    /**
     * What each faction needs for the next level. A faction without an entry never gets there. The next level also has a gate of its own,
     * and the step is only sure when that one is open too.
     */
    private static final String STEPS = """
            SELECT level.path, next.to_path AS next, name.title AS name, faction.key AS faction,
                   need.value ->> '$.amount' AS amount, neighbour.to_path AS neighbour,
                   (gate.value ->> ('$.factions.' || faction.key)) IS NOT 1 AS not_confirmed
            FROM derived_fields level
            JOIN derived_links next ON next.path = level.path AND next.field = 'levelUp' AND next.place = '$.next'
            JOIN json_each(level.value, '$.factions') faction
            JOIN json_each(level.value, '$.entries') need ON need.key = faction.value
            LEFT JOIN derived_links neighbour ON neighbour.path = level.path AND neighbour.field = 'levelUp'
                AND neighbour.place = '$.entries[' || need.key || '].neighbour'
            LEFT JOIN derived_fields gate ON gate.path = next.to_path AND gate.field = 'factionGate'
            LEFT JOIN names name ON name.path = next.to_path
            WHERE level.field = 'levelUp' AND level.value ->> '$.possible'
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

    private static final String TITLES = """
            SELECT name.path, name.title FROM derived_fields weight JOIN names name ON name.path = weight.path
            WHERE weight.field = 'levelUpWeight' AND name.title IS NOT NULL
            """;

    private record Step(String path, String next, @Nullable String name, String faction, String amount, @Nullable String neighbour,
                        boolean notConfirmed) {}

    private record PriceChange(String path, String modifier) {}

    private record Title(String path, String title) {}

    /**
     * @param weight   for everybody
     * @param sentence null when it counts as one
     * @param byTrait  for the factions with a trait it counts as so many instead
     */
    private record Weight(int weight, @Nullable String sentence, List<TraitWeight> byTrait) {}

    private record TraitWeight(int weight, String sentence, List<String> factions) {}

    /**
     * @param condition what it is about, such as "settlement"
     * @param values    for a settlement: a city, a camp, both, or none at all
     * @param sentence  the game's own; without one the words are Atelier's
     */
    private record Condition(@Nullable String condition, @Nullable List<String> values, String rule, @Nullable String sentence,
                             @Nullable String words) {
        @Nullable String text() {
            return sentence != null ? sentence : words;
        }

        boolean isBuiltNowhere() {
            return "settlement".equals(condition) && values != null && values.isEmpty();
        }
    }

    private record Gate(@Nullable String words) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final EffectReader effects;
    private final BuildingReader buildings;
    private final GrowthReader growth;
    private final DistrictIndex index;
    private final AdjacencyReader adjacency;
    private final DistrictTraits traits;
    private final BadRecords bad;
    private final Map<String, List<Step>> steps;
    private final Map<String, Set<String>> ownPrices;
    private final Map<String, Condition[]> placement;
    private final Map<String, Gate> gates;
    private final Map<String, Weight> weights;
    private final Map<String, String> titles;

    DistrictReader(Export export, Catalogue catalogue, RichText texts, Factions factions, EffectReader effects, BuildingReader buildings,
                   GrowthReader growth, DistrictIndex index, AdjacencyReader adjacency, DistrictTraits traits) {
        export.needs("priceChanges", "levelUp");
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.effects = effects;
        this.buildings = buildings;
        this.growth = growth;
        this.index = index;
        this.adjacency = adjacency;
        this.traits = traits;
        bad = export.bad();
        steps = export.sql(STEPS).query(Step.class).stream().collect(groupingBy(Step::path));
        ownPrices = export.sql(RAISES_ITS_OWN_PRICE).query(PriceChange.class).stream()
                .collect(groupingBy(PriceChange::path, mapping(PriceChange::modifier, toSet())));
        placement = export.field("placement", Condition[].class);
        gates = export.field("factionGate", Gate.class);
        weights = export.field("levelUpWeight", Weight.class);
        titles = export.sql(TITLES).query(Title.class).toMap(Title::path, Title::title);
    }

    List<District> read() {
        List<District> districts = index.all().stream().flatMap(entry -> bad.leaveOutIfBad(entry.path(), "district", () -> district(entry)).stream())
                .sorted(comparing(district -> district.building().ref(), Ref.BY_NAME)).toList();
        if (districts.stream().allMatch(district -> district.levels().isEmpty())) {
            bad.report("No District has a second level, so the site cannot read them any more.");
        }
        if (districts.stream().allMatch(district -> district.adjacency().isEmpty())) {
            bad.report("No District gets anything from its neighbours, so the site cannot read that any more.");
        }
        return districts;
    }

    /** The Districts with a page, and of those without one the ones that the page names because of their level weight. */
    List<NamedDistrict> notInPrices() {
        Stream<NamedDistrict> withPage = index.all().stream().filter(entry -> !growth.countsAsBuilt(entry.path()))
                .map(entry -> new NamedDistrict(entry.ref().name(), Optional.of(entry.ref())));
        Stream<NamedDistrict> withoutPage = weights.keySet().stream()
                .filter(path -> catalogue.listedAt(path).isEmpty() && !growth.countsAsBuilt(path) && !levelWeights(path).isEmpty())
                .map(path -> new NamedDistrict(texts.plain(titles.get(path)).orElseThrow(), Optional.empty()));
        return Stream.concat(withPage, withoutPage).sorted(comparing(NamedDistrict::name)).toList();
    }

    List<LevelWeight> levelWeights() {
        return weights.keySet().stream().flatMap(path -> levelWeights(path).stream()).sorted(comparing(LevelWeight::name)).toList();
    }

    /** Whatever counts has a weight. Without any weight in the file nobody knows. */
    List<Ref> notForLevels() {
        return weights.isEmpty() ? List.of()
                : index.all().stream().filter(entry -> !weights.containsKey(entry.path())).map(Catalogue.Entry::ref).sorted(Ref.BY_NAME).toList();
    }

    /** One whose name is not finished is a leftover. */
    private List<LevelWeight> levelWeights(String path) {
        if (index.isHigherLevel(path) || texts.plain(titles.get(path)).isEmpty()) {
            return List.of();
        }
        return bad.leaveOutIfBad(path, "level weight", () -> levelWeights(path, weights.get(path))).orElse(List.of());
    }

    /** What a trait changes is left out where no faction with that trait can have the District. */
    private List<LevelWeight> levelWeights(String path, Weight weight) {
        Stream<LevelWeight> forAll = weight.weight == 1 ? Stream.empty()
                : Stream.of(levelWeight(path, weight.weight, List.of(), weight.sentence));
        List<String> open = factions.openTo(path);
        Stream<LevelWeight> byTrait = weight.byTrait.stream().filter(trait -> trait.factions.stream().anyMatch(open::contains))
                .map(trait -> levelWeight(path, trait.weight, factions.onlyFor(trait.factions.stream().filter(open::contains).toList()),
                        trait.sentence));
        return Stream.concat(forAll, byTrait).toList();
    }

    private LevelWeight levelWeight(String path, int weight, List<Ref> onlyFor, @Nullable String sentence) {
        return new LevelWeight(texts.plain(titles.get(path)).orElseThrow(), catalogue.listedAt(path), weight, onlyFor,
                texts.read(sentence).orElseThrow());
    }

    private District district(Catalogue.Entry entry) {
        String path = entry.path();
        Set<String> ownPrice = ownPrices.getOrDefault(path, Set.of());
        List<EffectLine> neighbours = effects.linesOf(effects.applied(path, NEIGHBOURS));
        Building building = buildings.building(entry, effects(path, ownPrice), neighbours);
        if (conditions(path).anyMatch(Condition::isBuiltNowhere)) {
            building = building.toBuilder().costs(List.of()).build(); // the game puts it there, and nobody pays the price in the file
        }
        List<Level> levels = levels(path, building.onlyFor());
        Optional<String> doubt = Optional.of(DOUBT).filter(_ -> levels.stream().flatMap(level -> level.needs().stream()).anyMatch(Neighbours::notConfirmed));
        return traits.addTo(path, new District(building, Optional.ofNullable(gates.get(path)).map(Gate::words), adjacency.of(path),
                effects.linesOf(ownPrice), placement(path), levels, doubt, List.of()));
    }

    /** The Holy Oculum says how it changes the price of another District on the change, and once more on a record of its own. */
    private List<EffectLine> effects(String path, Set<String> ownPrice) {
        List<EffectLine> own = effects.linesOf(effects.applied(path, OWN, VILLAGE));
        List<String> said = own.stream().map(EffectLine::words).toList();
        List<String> otherPrices = effects.applied(path, PRICES).stream().filter(not(ownPrice::contains)).toList();
        return Stream.concat(own.stream(), effects.linesOf(otherPrices).stream().filter(line -> !said.contains(line.words()))).toList();
    }

    /** The game asks nothing under the rule "none", unless there are words for it. */
    private List<Rule> placement(String path) {
        return conditions(path).filter(one -> !one.rule.equals("none") || one.text() != null)
                .map(one -> new Rule(texts.read(one.text()).orElse(null), one.sentence != null)).toList();
    }

    private Stream<Condition> conditions(String path) {
        return Arrays.stream(placement.getOrDefault(path, new Condition[0]));
    }

    /**
     * Who does not reach a level does not reach the next one either, whatever the file says about that one. And when a level is not sure
     * for somebody, the next one is not either.
     */
    private List<Level> levels(String path, List<Ref> onlyFor) {
        var levels = new ArrayList<Level>();
        List<String> who = onlyFor.isEmpty() ? factions.major() : onlyFor.stream().map(Ref::key).toList();
        var notConfirmed = new HashSet<String>();
        List<Step> next = stepsFrom(path, who);
        while (!next.isEmpty()) {
            next.stream().filter(Step::notConfirmed).map(Step::faction).forEach(notConfirmed::add);
            levels.add(level(levels.size() + 2, next, notConfirmed));
            next = stepsFrom(next.getFirst().next, next.stream().map(Step::faction).toList());
        }
        return levels;
    }

    private List<Step> stepsFrom(String path, List<String> who) {
        return steps.getOrDefault(path, List.of()).stream().filter(step -> who.contains(step.faction)).toList();
    }

    private Level level(int number, List<Step> steps, Set<String> notConfirmed) {
        Step any = steps.getFirst();
        List<EffectLine> adds = effects.linesOf(addedBy(any)).stream().filter(not(DistrictReader::tellsHowToLevelUp)).toList();
        return new Level(number, texts.plain(any.name).orElse(null), needs(steps, notConfirmed), adds);
    }

    private static boolean tellsHowToLevelUp(EffectLine line) {
        return line.text().getFirst().link().filter(link -> link.key().equals(LEVEL_UP)).isPresent();
    }

    /** By their records and not by their words: a level can give the same once more, and says so in the same words. */
    private List<String> addedBy(Step step) {
        List<String> below = effects.applied(step.path, OWN, VILLAGE, NEIGHBOURS);
        return effects.applied(step.next, OWN, VILLAGE, NEIGHBOURS).stream().filter(not(below::contains)).toList();
    }

    private List<Neighbours> needs(List<Step> steps, Set<String> notConfirmed) {
        record Need(int amount, Optional<Ref> of, boolean notConfirmed) {}
        Map<Need, List<String>> needs = steps.stream().collect(groupingBy(
                step -> new Need(new BigDecimal(step.amount).intValueExact(), Optional.ofNullable(step.neighbour).flatMap(catalogue::at),
                        notConfirmed.contains(step.faction)),
                LinkedHashMap::new, mapping(Step::faction, toList())));
        return needs.entrySet().stream()
                .map(need -> new Neighbours(need.getKey().amount, need.getKey().of, factions.onlyFor(need.getValue()), need.getKey().notConfirmed))
                .toList();
    }
}
