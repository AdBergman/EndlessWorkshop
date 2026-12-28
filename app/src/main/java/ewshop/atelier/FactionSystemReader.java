package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.faction.MajorFaction.Explained;
import ewshop.core.faction.MajorFaction.Gauge;
import ewshop.core.faction.MajorFaction.How;
import ewshop.core.faction.MajorFaction.PriceChange;
import ewshop.core.faction.MajorFaction.PriceRule;
import ewshop.core.faction.MajorFaction.Seat;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what the game has for one faction alone: its gauge, its prices, its words and its seat in the Council. */
final class FactionSystemReader {
    private static final String GAUGES = """
            SELECT from_path AS affinity, to_path AS gauge FROM edges
            WHERE to_category = 'EmpireFactionGaugeDefinition' AND proof = 'proven' ORDER BY id
            """;

    /** The glossary of battles is left out: its words can name a faction without belonging to it. */
    private static final String GENERAL_TERMS = "SELECT DISTINCT from_path FROM edges WHERE from_category = 'StaticDataTooltipDefinition_Game'";

    private record GaugeOf(String affinity, String gauge) {}

    private record SeatAccess(String words, @Nullable List<String> factions) {}

    /** @param internal it has a name, but not for players */
    private record Changer(boolean internal) {}

    /** @param inUse something in the game brings this change */
    private record Change(boolean inUse, String type, @Nullable BigDecimal value, List<Changer> givenBy) {}

    private record BasePrice(String words, @Nullable List<Object> givenBy, @Nullable List<Change> changedBy) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final NamesWithoutPage names;
    private final StepReader steps;
    private final BadRecords bad;
    private final Map<String, List<GaugeOf>> gauges;
    private final Map<String, BasePrice[]> prices;
    private final Map<String, Map<String, String>> priceLinks;
    private final Map<String, SeatAccess> seats;
    private final List<Explained> terms;

    FactionSystemReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, NamesWithoutPage names, StepReader steps) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.names = names;
        this.steps = steps;
        bad = export.bad();
        gauges = export.sql(GAUGES).query(GaugeOf.class).stream().collect(groupingBy(GaugeOf::affinity));
        prices = export.field("basePrices", BasePrice[].class);
        priceLinks = export.links("basePrices");
        seats = export.field("seatAccess", SeatAccess.class);
        Set<String> general = Set.copyOf(export.sql(GENERAL_TERMS).query(String.class).list());
        terms = catalogue.listed(Kind.TERM).stream().filter(entry -> general.contains(entry.path()))
                .map(entry -> new Explained(entry.ref(), texts.read(entry.description()))).filter(term -> term.text().isPresent())
                .sorted(Comparator.comparing(Explained::ref, Ref.BY_NAME)).toList();
    }

    /** @param traits the paths of what the faction begins with. A gauge hangs on its affinity */
    List<Gauge> gaugesOf(List<String> traits) {
        return gaugePaths(traits).stream().flatMap(path -> bad.leaveOutIfBad(path, "gauge", () -> gauge(path)).stream()).toList();
    }

    private Gauge gauge(String path) {
        return new Gauge(names.name(path), names.text(path), steps.of(path));
    }

    List<String> gaugePaths(List<String> traits) {
        return traits.stream().flatMap(trait -> gauges.getOrDefault(trait, List.of()).stream()).map(GaugeOf::gauge).distinct().toList();
    }

    /** @param traits the paths of what the faction begins with. One of them gives the price */
    List<PriceRule> pricesOf(Ref faction, List<String> traits) {
        return prices.keySet().stream().sorted().flatMap(path -> IntStream.range(0, prices.get(path).length)
                .filter(index -> isGivenBy(traits, path, index)).boxed()
                .flatMap(index -> bad.leaveOutIfBad(path, "price of a faction", () -> price(faction, path, index)).stream())).toList();
    }

    private boolean isGivenBy(List<String> traits, String path, int index) {
        List<Object> givers = prices.get(path)[index].givenBy;
        return givers != null && IntStream.range(0, givers.size())
                .anyMatch(giver -> traits.contains(linksOf(path).get("$[" + index + "].givenBy[" + giver + "].key")));
    }

    private Map<String, String> linksOf(String path) {
        return priceLinks.getOrDefault(path, Map.of());
    }

    private PriceRule price(Ref faction, String path, int index) {
        BasePrice price = prices.get(path)[index];
        List<Change> changes = Optional.ofNullable(price.changedBy).orElse(List.of());
        List<PriceChange> changedBy = IntStream.range(0, changes.size()).filter(change -> changes.get(change).inUse).boxed()
                .flatMap(change -> changes(faction, changes.get(change), linksOf(path), "$[" + index + "].changedBy[" + change + "]"))
                .distinct().toList();
        return new PriceRule(price.words, changedBy);
    }

    /** Two factions can pay the same price, and only one of them has what lowers it. */
    private Stream<PriceChange> changes(Ref faction, Change change, Map<String, String> links, String place) {
        return IntStream.range(0, change.givenBy.size()).filter(giver -> !change.givenBy.get(giver).internal)
                .mapToObj(giver -> links.get(place + ".givenBy[" + giver + "].key")).filter(path -> sources.canBeHadBy(faction, path))
                .flatMap(path -> catalogue.at(path).stream()).map(by -> new PriceChange(by, Json.word(How.values(), change.type), change.value));
    }

    List<Seat> seatsOf(Ref faction) {
        return seats.entrySet().stream().filter(seat -> List.of(faction.key()).equals(seat.getValue().factions))
                .flatMap(seat -> bad.leaveOutIfBad(seat.getKey(), "seat in the Council",
                        () -> new Seat(names.name(seat.getKey()), seat.getValue().words)).stream())
                .sorted(Comparator.comparing(Seat::name)).toList();
    }

    /** The words that the game explains with this faction and with no other. */
    List<Explained> termsOf(Ref faction, List<Ref> all) {
        return terms.stream().filter(term -> namedIn(term.text().orElseThrow(), all).equals(List.of(faction))).toList();
    }

    /** One of the Tahuks is a Tahuk. */
    private static List<Ref> namedIn(List<Piece> text, List<Ref> all) {
        String words = EffectLine.words(text);
        return all.stream().filter(faction -> Pattern.compile("(?<!\\p{L})" + Pattern.quote(faction.name().replaceFirst("s$", "")) + "s?(?!\\p{L})")
                .matcher(words).find()).toList();
    }
}
