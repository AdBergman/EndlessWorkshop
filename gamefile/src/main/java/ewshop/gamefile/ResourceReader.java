package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Building;
import ewshop.domain.Cities.Booster;
import ewshop.domain.Cities.ResourceRules;
import ewshop.domain.Cost;
import ewshop.domain.Cost.Purpose;
import ewshop.domain.District;
import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Resource;
import ewshop.domain.Resource.AtStock;
import ewshop.domain.Resource.Extractor;
import ewshop.domain.Resource.Giver;
import ewshop.domain.Resource.Group;
import ewshop.domain.Resource.MarketPrice;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Units;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the resources that the market has, what digs them up and what is paid with them. */
final class ResourceReader {
    private static final String EXTRACTORS = """
            SELECT deposit.to_path AS resource, place.from_path AS extractor, place.to_path AS place
            FROM edges place
            JOIN edges deposit ON deposit.from_path = place.to_path AND deposit.proof = 'proven' AND deposit.to_path IS NOT NULL
                AND deposit.json_pointer LIKE '/ResourceDefinitionReference/%'
            WHERE place.from_category = 'ExtractorDefinition' AND place.proof = 'proven'
              AND place.json_pointer LIKE '/PointOfInterestPrerequisite/%'
            """;

    private static final String RULES = """
            SELECT price.value ->> '$.price' AS name, price.value ->> '$.numbers.times' AS times,
                   price.value ->> '$.numbers.perCity' AS for_each_city, price.value ->> '$.numbers.leastCities' AS least_cities,
                   price.value ->> '$.numbers.perOtherTerritory' AS for_each_other_territory, price.value ->> '$.numbers.turns' AS turns,
                   price.value ->> '$.gameSpeed' IS NOT NULL AS follows_speed
            FROM derived_fields rules, json_each(rules.value) price
            WHERE rules.field = 'basePrices'
            """;

    /** So many of it on the market: none, some and many. */
    private static final List<Integer> STOCKS = List.of(0, 20, 60);

    private record Deposit(String resource, String extractor, String place) {}

    /**
     * @param times        what the market's price is taken by, only for buying and selling. The others are only of a booster
     * @param followsSpeed the speed of the game has a factor for this price
     */
    private record Rule(String name, @Nullable BigDecimal times, @Nullable Integer forEachCity, @Nullable Integer leastCities,
                        @Nullable Integer forEachOtherTerritory, @Nullable Integer turns, boolean followsSpeed) {
        Optional<Booster> booster() {
            if (forEachCity == null || leastCities == null || forEachOtherTerritory == null || turns == null) {
                return Optional.empty();
            }
            return Optional.of(new Booster(forEachCity, leastCities, forEachOtherTerritory, turns, followsSpeed));
        }
    }

    /** @param slot the game shows them in this order */
    private record Row(String kind, int slot, boolean allowBooster) {}

    /** @param least it never falls below this */
    private record Price(int first, int least, int base, int perBought, int turns) {
        /** The game's own formula, from the export's manual, while nobody has bought any. */
        BigDecimal at(int stock) {
            BigDecimal fallen = BigDecimal.valueOf((base - 5) * 40L).divide(BigDecimal.valueOf(stock + 20L), 2, RoundingMode.HALF_UP);
            BigDecimal shortest = fallen.add(BigDecimal.TEN).max(BigDecimal.valueOf(least)).stripTrailingZeros();
            return shortest.scale() < 0 ? shortest.setScale(0) : shortest; // 50, and not 5E+1
        }
    }

    private record Priced(Ref ref, List<Cost> costs) {}

    private final Catalogue catalogue;
    private final BadRecords bad;
    private final CostReader costs;
    private final Map<String, Row> resources;
    private final Map<String, Price> prices;
    private final Map<String, Catalogue.Entry> extractors;
    /** By resource. */
    private final Map<String, Ref> deposits;
    private final Map<String, Rule> rules;

    ResourceReader(Export export, Catalogue catalogue, CostReader costs) {
        export.needs("basePrices");
        this.catalogue = catalogue;
        bad = export.bad();
        this.costs = costs;
        resources = export.field("resource", Row.class);
        prices = export.field("marketPrice", Price.class);
        Map<String, Catalogue.Entry> listed = catalogue.all().stream().filter(Catalogue.Entry::listed)
                .collect(toMap(Catalogue.Entry::path, entry -> entry));
        List<Deposit> places = export.sql(EXTRACTORS).query(Deposit.class).list();
        deposits = places.stream().filter(deposit -> listed.containsKey(deposit.place))
                .collect(toMap(Deposit::resource, deposit -> listed.get(deposit.place).ref(), (first, _) -> first));
        extractors = places.stream().filter(deposit -> listed.containsKey(deposit.extractor))
                .collect(toMap(Deposit::resource, deposit -> listed.get(deposit.extractor), (first, _) -> first));
        rules = export.sql(RULES).query(Rule.class).stream().collect(toMap(Rule::name, rule -> rule, (first, _) -> first));
    }

    ResourceRules rules(Things things) {
        Optional<Booster> booster = rule("resourceBooster").flatMap(Rule::booster);
        bad.reportIfNone("price of a Resource Booster, with its numbers", booster.stream());
        return new ResourceRules(rule("marketBuying").map(Rule::times).orElse(null), rule("marketSelling").map(Rule::times).orElse(null),
                booster.orElse(null), onEveryDeposit(things));
    }

    /** Nothing as soon as one of them differs: then each has to say it itself. */
    private List<EffectLine> onEveryDeposit(Things things) {
        List<List<EffectLine>> different = catalogue.listed(Kind.RESOURCE_DEPOSIT).stream()
                .map(deposit -> things.find(deposit.ref().key()).orElseThrow().effects()).distinct().toList();
        return different.size() == 1 ? different.getFirst() : List.of();
    }

    private Optional<Rule> rule(String name) {
        return Optional.ofNullable(rules.get(name));
    }

    List<Resource> read(Things things, Units units, List<District> districts, List<Building> improvements) {
        List<Building> buildings = Stream.concat(districts.stream().map(District::building), improvements.stream()).toList();
        List<Priced> priced = Stream.of(
                units.units().stream().map(unit -> new Priced(unit.ref(), unit.costs())),
                buildings.stream().map(one -> new Priced(one.ref(), one.costs())),
                extractors.values().stream().flatMap(entry -> bad.leaveOutIfBad(entry.path(), "price of an extractor",
                        () -> new Priced(entry.ref(), costs.of(entry.path(), Purpose.BUILD, 0))).stream()))
                .flatMap(all -> all).sorted(comparing(Priced::ref, comparing(Ref::kind).thenComparing(Ref.BY_NAME))).toList();
        return catalogue.all().stream()
                .filter(entry -> entry.listed() && resources.containsKey(entry.path()) && group(entry.path()).isPresent())
                .sorted(comparing(entry -> resources.get(entry.path()).slot))
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "resource", () -> resource(entry, things, priced)).stream()).toList();
    }

    private Resource resource(Catalogue.Entry entry, Things things, List<Priced> priced) {
        String path = entry.path();
        Thing thing = things.find(entry.ref().key()).orElseThrow();
        return new Resource(entry.ref(), group(path).orElseThrow(), thing.text(),
                Optional.ofNullable(prices.get(path)).map(ResourceReader::marketPrice).orElse(null),
                resources.get(path).allowBooster ? thing.effects() : List.of(),
                Optional.ofNullable(extractors.get(path)).map(extractor -> extractor(extractor, things)), Optional.ofNullable(deposits.get(path)),
                givers(things, entry.ref()),
                priced.stream().filter(one -> isPaidWith(entry.ref(), one)).map(Priced::ref).toList());
    }

    /** If the formula ever changes, it no longer gives the first price that the file has. */
    private static MarketPrice marketPrice(Price price) {
        boolean isTheFormula = price.at(0).compareTo(BigDecimal.valueOf(price.first)) == 0;
        return new MarketPrice(price.first, price.least, price.perBought, price.turns,
                isTheFormula ? STOCKS.stream().map(stock -> new AtStock(stock, price.at(stock))).toList() : List.of());
    }

    /** Everything that a player can have or meet with a line such as "+1 Glassteel on City Hall". Room for more in stock gives none. */
    private static List<Giver> givers(Things things, Ref resource) {
        Pattern gives = Pattern.compile("\\+\\d+ " + Pattern.quote(resource.name()) + "\\b(?! stock capacity).*");
        return things.byKey().values().stream()
                .filter(thing -> thing.listed() && thing.levelOf().isEmpty() && thing.ref().kind() != Kind.EXTRACTOR)
                .map(thing -> new Giver(thing.ref(), thing.faction(),
                        thing.effects().stream().filter(line -> gives.matcher(EffectLine.words(line.text())).matches()).toList()))
                .filter(giver -> !giver.effects().isEmpty()).sorted(comparing(Giver::ref, Ref.BY_NAME)).toList();
    }

    private Extractor extractor(Catalogue.Entry entry, Things things) {
        return new Extractor(entry.ref(), costs.of(entry.path(), Purpose.BUILD, 0), things.find(entry.ref().key()).orElseThrow().effects());
    }

    /** The other resources belong to one faction each, and no market has them. */
    private Optional<Group> group(String path) {
        return Arrays.stream(Group.values()).filter(group -> group.name().equalsIgnoreCase(resources.get(path).kind)).findFirst();
    }

    private static boolean isPaidWith(Ref resource, Priced thing) {
        return thing.costs.stream().anyMatch(cost -> cost.currency().equals(resource));
    }
}
