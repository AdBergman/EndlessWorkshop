package ewshop.atelier;

import ewshop.core.Cost;
import ewshop.core.Cost.Growth;
import ewshop.core.Cost.Purpose;
import ewshop.core.Ref;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Prices. The export has them in four fields: Industry, Industry by Era, what is paid at once, and resources. A cost of 0 or -1 means none. */
final class CostReader {
    private static final String INDUSTRY = "GameIndustry";
    private static final Map<String, String> PAID_AT_ONCE = Map.of(
            "MoneyInstantCostDefinition", "GameDust",
            "InfluenceInstantCostDefinition", "GameInfluence");
    /** For what the export gives with a word for the currency. */
    private static final Map<String, String> CURRENCIES = Map.of("Dust", "GameDust", "Influence", "GameInfluence", "Science", "GameScience");

    private record EraPrices(List<EraPrice> prices) {}

    private record EraPrice(int fromEra, int price) {}

    /** @param words a number, or a rule such as "40 + 10 × Lamp Posts"; without them the value counts */
    private record Production(@Nullable Integer value, @Nullable String words) {}

    /**
     * @param rule  the game's name for the rule behind the price
     * @param words the amount or the rule with its currency: "300 Copper", or "Copper: 40 + 10 × Lamp Posts"
     */
    private record Instant(String field, int constant, @Nullable String rule, @Nullable String words) {}

    private record Resource(BigDecimal amount) {}

    private final Catalogue catalogue;
    private final GrowthReader growth;
    private final Map<String, EraPrices> byEra;
    private final Map<String, Production> production;
    private final Map<String, Map<String, String>> productionLinks;
    private final Map<String, Instant[]> instant;
    private final Map<String, Resource[]> resources;
    private final Map<String, Map<String, String>> resourceLinks;

    CostReader(Export export, Catalogue catalogue, GrowthReader growth) {
        this.catalogue = catalogue;
        this.growth = growth;
        byEra = export.field("unitEraCosts", EraPrices.class);
        production = export.field("productionCost", Production.class);
        productionLinks = export.links("productionCost");
        instant = export.field("instantCosts", Instant[].class);
        resources = export.field("resourceCosts", Resource[].class);
        resourceLinks = export.links("resourceCosts");
    }

    /** @param word the export's word for what is paid, such as Influence */
    Ref currency(String word) {
        return Optional.ofNullable(CURRENCIES.get(word)).map(catalogue::withKey)
                .orElseThrow(() -> new IllegalStateException("is paid with something that the site does not know: " + word));
    }

    /** @param firstEra the Era in which the thing can first be had, or 0 */
    List<Cost> of(String path, Purpose purpose, int firstEra) {
        var costs = new ArrayList<Cost>();
        if (purpose != Purpose.UPGRADE) { // the file can have an Industry price for it, but a City never builds an evolved unit
            costs.addAll(Cost.from(firstEra, industry(path, purpose)));
        }
        Instant[] atOnce = instant.getOrDefault(path, new Instant[0]);
        var besides = new ArrayList<Cost>();
        for (Instant cost : atOnce) {
            if (cost.words != null || cost.constant > 0) {
                String price = cost.words != null ? withoutCurrency(cost.words) : String.valueOf(cost.constant);
                besides.add(cost(purpose, price, catalogue.withKey(PAID_AT_ONCE.get(cost.field)), Optional.empty()));
            }
        }
        Resource[] paid = resources.getOrDefault(path, new Resource[0]);
        for (int index = 0; index < paid.length; index++) {
            String resource = resourceLinks.get(path).get("$[" + index + "].resource");
            besides.add(ofResource(path, purpose, paid[index].amount.intValueExact(), catalogue.at(resource).orElseThrow()));
        }
        boolean doubtful = purpose == Purpose.RECRUIT && Arrays.stream(atOnce).anyMatch(CostReader::isOfAnEvolution);
        besides.forEach(cost -> costs.add(doubtful ? cost.butNotConfirmed() : cost));
        return costs;
    }

    /** A first form costs Industry. The file has one that also has the price of an evolution, probably because it was once an evolved unit. */
    private static boolean isOfAnEvolution(Instant cost) {
        return cost.rule != null && cost.rule.contains("_Upgrade_");
    }

    private List<Cost> industry(String path, Purpose purpose) {
        Ref industry = catalogue.withKey(INDUSTRY);
        if (byEra.containsKey(path)) {
            return byEra.get(path).prices.stream()
                    .map(price -> new Cost(purpose, Optional.of(price.price), Optional.empty(), industry, Optional.of(price.fromEra),
                            Optional.empty(), false)).toList();
        }
        Production cost = production.get(path);
        if (cost == null || cost.value != null && cost.value <= 0) {
            return List.of();
        }
        String price = cost.words != null ? cost.words : cost.value.toString();
        String formula = productionLinks.getOrDefault(path, Map.of()).get("$.formula");
        return List.of(cost(purpose, price, industry, growth.of(path, formula, price)));
    }

    private Cost ofResource(String path, Purpose purpose, int amount, Ref resource) {
        return new Cost(purpose, Optional.of(amount), Optional.empty(), resource, Optional.empty(), growth.ofItself(path, amount, resource), false);
    }

    private static Cost cost(Purpose purpose, String price, Ref currency, Optional<Growth> grows) {
        return price.matches("\\d+")
                ? Cost.of(purpose, Integer.parseInt(price), currency)
                : new Cost(purpose, Optional.empty(), Optional.of(price), currency, Optional.empty(), grows, false);
    }

    private static String withoutCurrency(String words) {
        return words.matches("\\d+ \\p{L}+") ? words.split(" ")[0] : words.replaceFirst("^\\p{L}+: ", "");
    }
}
