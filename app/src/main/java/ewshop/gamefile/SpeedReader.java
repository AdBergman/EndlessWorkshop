package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.joining;

import ewshop.domain.Ref;
import ewshop.domain.Winning.FixedPrice;
import ewshop.domain.Winning.Speed;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the speeds of a game, and which prices are the same at all of them. */
final class SpeedReader {
    private static final String NAMED = """
            SELECT speed.path, speed.key, names.title AS name FROM records speed JOIN names ON names.path = speed.path
            WHERE speed.path IN (SELECT path FROM derived_fields WHERE field = 'gameSpeed')
            """;

    /** The page says "most prices" of these, so they must agree. */
    private static final List<String> PRICES = List.of("ProductionCostMultiplier", "MoneyInstantCostMultiplier", "InfluenceInstantCostMultiplier",
            "CadaversInstantCostMultiplier", "LuxuryCostMultiplier", "StrategicCostMultiplier", "TechnologyCostMultiplier",
            "PopulationCostMultiplier");

    /** Such a price is a share of another that follows the speed, or is paid for each turn of a wait that is longer in a slower game. */
    private static final Set<String> FOLLOWS_BY_ITSELF = Set.of("times", "perFood", "perScience", "perTurn");

    private record Named(String path, String key, String name) {}

    /** One of the two. */
    private record Change(String field, @Nullable BigDecimal factor, @Nullable Integer turns) {}

    private record SpeedRules(String choice, Integer lastTurn, @Nullable Integer describedTurns, List<Change> changes) {
        boolean isOffered() {
            return choice.equals("offered");
        }

        BigDecimal factor(String field) {
            return change(field).factor;
        }

        Change change(String field) {
            return changes.stream().filter(one -> one.field.equals(field)).findFirst()
                    .orElseThrow(() -> new IllegalStateException("does not say its " + field));
        }
    }

    /**
     * @param gameSpeed what of the speed it is multiplied with; null for nothing
     * @param givenBy   what a faction needs for it; null when everybody pays it
     */
    private record BasePrice(String words, @Nullable String gameSpeed, @Nullable Map<String, BigDecimal> numbers, @Nullable List<Object> givenBy) {
        boolean isFixed() {
            return gameSpeed == null && numbers != null && Collections.disjoint(numbers.keySet(), FOLLOWS_BY_ITSELF);
        }
    }

    private final Export export;
    private final Catalogue catalogue;
    private final Factions factions;
    private final RichText texts;
    private final BadRecords bad;

    SpeedReader(Export export, Catalogue catalogue, Factions factions, RichText texts) {
        this.export = export;
        this.catalogue = catalogue;
        this.factions = factions;
        this.texts = texts;
        bad = export.bad();
    }

    /** Without the speeds that nobody can choose. */
    List<Speed> speeds() {
        Map<String, SpeedRules> rules = export.field("gameSpeed", SpeedRules.class);
        return export.sql(NAMED).query(Named.class).list().stream().filter(one -> rules.containsKey(one.path) && rules.get(one.path).isOffered())
                .sorted(comparing(one -> rules.get(one.path).lastTurn))
                .flatMap(one -> bad.leaveOutIfBad(one.path, "game speed", () -> speed(one, rules.get(one.path))).stream()).toList();
    }

    private Speed speed(Named named, SpeedRules rules) {
        return Speed.builder()
                .key(named.key)
                .name(texts.plain(named.name).orElseThrow())
                .lastTurn(rules.lastTurn)
                .describedTurn(Optional.ofNullable(rules.describedTurns).filter(turn -> !turn.equals(rules.lastTurn)))
                .prices(OneNumber.of(PRICES.stream().map(rules::factor)).orElseThrow())
                .tidefalls(rules.factor("RecessTurnMultiplier"))
                .hold(rules.factor("DefaultGameSpeedMultiplier"))
                .statuses(rules.factor("StatusDurationMultiplier"))
                .turnsWithoutCapital(rules.change("EliminationCountdownDurationForNoMoreAssets").turns)
                .turnsWithoutDust(rules.change("EliminationCountdownDurationForBankruptcy").turns)
                .build();
    }

    /** What everybody pays comes first. */
    List<FixedPrice> fixedPrices() {
        Map<String, Map<String, String>> links = export.links("basePrices");
        List<FixedPrice> read = export.field("basePrices", BasePrice[].class).entrySet().stream().sorted(Map.Entry.comparingByKey())
                .flatMap(entry -> IntStream.range(0, entry.getValue().length).filter(index -> entry.getValue()[index].isFixed()).boxed()
                        .flatMap(index -> bad.leaveOutIfBad(entry.getKey(), "price", () -> new FixedPrice(entry.getValue()[index].words,
                                payers(entry.getValue()[index], links.getOrDefault(entry.getKey(), Map.of()), index))).stream()))
                .sorted(comparing(price -> price.factions().stream().map(Ref::name).collect(joining()))).toList();
        bad.reportIfNone("price that is the same at every game speed", read.stream());
        return read;
    }

    private List<Ref> payers(BasePrice price, Map<String, String> links, int index) {
        List<Object> givers = Objects.requireNonNullElse(price.givenBy, List.of());
        List<Ref> payers = IntStream.range(0, givers.size()).mapToObj(giver -> links.get("$[" + index + "].givenBy[" + giver + "].key"))
                .filter(Objects::nonNull).flatMap(trait -> factions.withTrait(trait).stream()).distinct()
                .map(catalogue::withKey).sorted(Ref.BY_NAME).toList();
        if (payers.isEmpty() && !givers.isEmpty()) {
            throw new IllegalStateException("has a price for somebody, and no faction begins with it: " + price.words);
        }
        return payers;
    }
}
