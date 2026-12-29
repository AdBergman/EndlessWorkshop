package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.MajorFaction.Explained;
import ewshop.domain.faction.MajorFaction.Gauge;
import ewshop.domain.faction.MajorFaction.How;
import ewshop.domain.faction.MajorFaction.PriceChange;
import ewshop.domain.faction.MajorFaction.PriceRule;
import ewshop.domain.faction.Rise;
import ewshop.domain.faction.Rise.Part;
import java.math.BigDecimal;
import java.util.ArrayList;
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

/** Reads what the game has for one faction alone: its gauge, its prices and its words. */
final class FactionSystemReader {
    private static final String GAUGES = """
            SELECT from_path AS affinity, to_path AS gauge FROM edges
            WHERE to_category = 'EmpireFactionGaugeDefinition' AND proof = 'proven' ORDER BY id
            """;

    private static final String GAUGE_WORDS = """
            SELECT gauge.from_path AS gauge, gauge.json_pointer AS place, texts.text
            FROM edges gauge
            JOIN edges word ON word.from_path = gauge.to_path AND word.proof = 'proven' AND word.json_pointer =
                iif(gauge.json_pointer = '/SerializableGaugePropertyOverride', '/Localization', '/Description')
            JOIN texts ON texts.text_key = word.to_key AND texts.ordinal = 0 AND texts.unfinished = 0
            WHERE gauge.from_category = 'EmpireFactionGaugeDefinition' AND gauge.proof = 'proven'
            """;
    private static final String UNIT = "/SerializableGaugePropertyOverride";
    private static final String LOST = "/SerializableNotificationLossUIMapperName";
    /** Some gauges name what they count only in the text of a step: "Reach {0} Ruins across Saiadha". */
    private static final Pattern IN_A_STEP = Pattern.compile("^Reach \\{0} (\\p{Lu}\\p{L}+)");

    /** The glossary of battles is left out: its words can name a faction without belonging to it. */
    private static final String GENERAL_TERMS = "SELECT DISTINCT from_path FROM edges WHERE from_category = 'StaticDataTooltipDefinition_Game'";

    /** Who can force a treaty pays for it. The price itself does not say who that is. */
    private static final String CAN_FORCE_A_TREATY = """
            SELECT gives.path FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect,
                json_each(effect.value, '$.names') name
            WHERE gives.field = 'gives' AND name.value ->> '$.field' = 'DiplomaticAbilities' AND name.value ->> '$.name' = 'ForceTreaty'
            """;
    private static final String FORCE_A_TREATY = "forceTreaty";

    private record GaugeOf(String affinity, String gauge) {}

    private record GaugeWord(String gauge, String place, String text) {}

    /** @param internal it has a name, but not for players */
    private record Changer(boolean internal) {}

    /** @param inUse something in the game brings this change */
    private record Change(boolean inUse, String type, @Nullable BigDecimal value, List<Changer> givenBy) {}

    /** @param perFurther for each one after the first. With none at all the price is lower than its base by the same amount */
    private record Numbers(@Nullable BigDecimal base, @Nullable BigDecimal perEarlier, @Nullable BigDecimal perFurther, @Nullable BigDecimal most) {}

    private record BasePrice(String price, String words, @Nullable Numbers numbers, @Nullable List<Object> givenBy,
                             @Nullable List<Change> changedBy) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final NamesWithoutPage names;
    private final StepReader steps;
    private final BadRecords bad;
    private final Map<String, List<GaugeOf>> gauges;
    private final Map<String, Map<String, String>> gaugeWords;
    private final Map<String, BasePrice[]> prices;
    private final Map<String, Map<String, String>> priceLinks;
    private final List<Ref> forcers;
    private final Map<Ref, List<Explained>> terms;

    FactionSystemReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, NamesWithoutPage names, StepReader steps) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.names = names;
        this.steps = steps;
        bad = export.bad();
        gauges = export.sql(GAUGES).query(GaugeOf.class).stream().collect(groupingBy(GaugeOf::affinity));
        gaugeWords = export.sql(GAUGE_WORDS).query(GaugeWord.class).stream()
                .collect(groupingBy(GaugeWord::gauge, toMap(GaugeWord::place, GaugeWord::text, (first, _) -> first)));
        prices = export.field("basePrices", BasePrice[].class);
        priceLinks = export.links("basePrices");
        bad.reportIfNone("price for forcing a treaty",
                prices.values().stream().flatMap(Arrays::stream).filter(price -> FORCE_A_TREATY.equals(price.price)));
        forcers = export.sql(CAN_FORCE_A_TREATY).query(String.class).stream()
                .flatMap(path -> bad.leaveOutIfBad(path, "who can force a treaty", () -> sources.onlyFor(path)).stream())
                .flatMap(List::stream).toList();
        bad.reportIfNone("faction that can force a treaty", forcers.stream());
        Set<String> general = Set.copyOf(export.sql(GENERAL_TERMS).query(String.class).list());
        terms = termsOfOne(catalogue.listed(Kind.TERM).stream().filter(entry -> general.contains(entry.path()))
                .map(entry -> new Explained(entry.ref(), texts.read(entry.description()))).filter(term -> term.text().isPresent())
                .sorted(Comparator.comparing(Explained::ref, Ref.BY_NAME)).toList());
    }

    /** @param traits the paths of what the faction begins with. A gauge hangs on its affinity */
    List<Gauge> gaugesOf(List<String> traits) {
        return gaugePaths(traits).stream().flatMap(path -> bad.leaveOutIfBad(path, "gauge", () -> gauge(path)).stream()).toList();
    }

    private Gauge gauge(String path) {
        Map<String, String> words = gaugeWords.getOrDefault(path, Map.of());
        String unit = texts.plain(words.get(UNIT)).or(() -> words.values().stream().sorted().map(IN_A_STEP::matcher).filter(Matcher::find)
                .map(word -> word.group(1)).findFirst()).orElse(null);
        return new Gauge(names.name(path), names.text(path), unit, texts.read(words.get(LOST)), steps.of(path));
    }

    List<String> gaugePaths(List<String> traits) {
        return traits.stream().flatMap(trait -> gauges.getOrDefault(trait, List.of()).stream()).map(GaugeOf::gauge).distinct().toList();
    }

    /** @param traits the paths of what the faction begins with. One of them gives the price */
    List<PriceRule> pricesOf(Ref faction, List<String> traits) {
        return prices.keySet().stream().sorted().flatMap(path -> IntStream.range(0, prices.get(path).length)
                .filter(index -> isGivenBy(traits, path, index)
                        || FORCE_A_TREATY.equals(prices.get(path)[index].price) && forcers.contains(faction)).boxed()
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
        return new PriceRule(price.words, Optional.ofNullable(price.numbers).flatMap(FactionSystemReader::rise), changedBy);
    }

    private static Optional<Rise> rise(Numbers numbers) {
        BigDecimal more = numbers.perEarlier != null ? numbers.perEarlier : numbers.perFurther;
        if (numbers.base == null || more == null) {
            return Optional.empty();
        }
        BigDecimal withNone = numbers.perEarlier != null ? numbers.base : numbers.base.subtract(more);
        return Optional.of(new Rise(withNone.intValueExact(), List.of(new Part(more.intValueExact(), Optional.empty())),
                Optional.ofNullable(numbers.most).map(BigDecimal::intValueExact), Optional.empty()));
    }

    /** Two factions can pay the same price, and only one of them has what lowers it. */
    private Stream<PriceChange> changes(Ref faction, Change change, Map<String, String> links, String place) {
        return IntStream.range(0, change.givenBy.size()).filter(giver -> !change.givenBy.get(giver).internal)
                .mapToObj(giver -> links.get(place + ".givenBy[" + giver + "].key")).filter(path -> sources.canBeHadBy(faction, path))
                .flatMap(path -> catalogue.at(path).stream()).map(by -> new PriceChange(by, Json.word(How.values(), change.type), change.value));
    }

    /** The words that the game explains with this faction and with no other. */
    List<Explained> termsOf(Ref faction) {
        return terms.getOrDefault(faction, List.of());
    }

    private Map<Ref, List<Explained>> termsOfOne(List<Explained> terms) {
        Map<Ref, Pattern> names = catalogue.listed(Kind.MAJOR_FACTION).stream().map(Catalogue.Entry::ref)
                .collect(toMap(faction -> faction, FactionSystemReader::nameOf));
        Map<Ref, List<Explained>> ofOne = new HashMap<>();
        for (Explained term : terms) {
            String words = EffectLine.words(term.text().orElseThrow());
            List<Ref> named = names.keySet().stream().filter(faction -> names.get(faction).matcher(words).find()).toList();
            if (named.size() == 1) {
                ofOne.computeIfAbsent(named.getFirst(), _ -> new ArrayList<>()).add(term);
            }
        }
        return ofOne;
    }

    /** One of the Tahuks is a Tahuk. */
    private static Pattern nameOf(Ref faction) {
        return Pattern.compile("(?<!\\p{L})" + Pattern.quote(faction.name().replaceFirst("s$", "")) + "s?(?!\\p{L})");
    }
}
