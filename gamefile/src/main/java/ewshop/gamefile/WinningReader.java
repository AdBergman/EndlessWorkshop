package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Cities;
import ewshop.domain.Cost;
import ewshop.domain.HeroRules;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Winning;
import ewshop.domain.Winning.ByMap;
import ewshop.domain.Winning.Cheaper;
import ewshop.domain.Winning.Condition;
import ewshop.domain.Winning.Difficulty;
import ewshop.domain.Winning.Monument;
import ewshop.domain.Winning.OtherWay;
import ewshop.domain.Winning.Pacifying;
import ewshop.domain.Winning.Path;
import ewshop.domain.Winning.Payment;
import ewshop.domain.Winning.Rule;
import ewshop.domain.Winning.Trait;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.WinningOver;
import ewshop.domain.faction.WinningOver.Change;
import java.math.BigDecimal;
import java.math.MathContext;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the ways to win. Only a condition of the standard options has the field {@code victoryCondition}. */
final class WinningReader {
    /** The two ways without a path have their names in other places than the rest. */
    private static final String OTHER_WAYS = """
            SELECT way.path, way.key, name.text AS name, sentence.text
            FROM derived_fields way
            JOIN records shown ON shown.path = way.path
            LEFT JOIN texts name ON name.text_key = shown.json ->> '$.VictoryTitle' AND name.ordinal = 0 AND name.unfinished = 0
            LEFT JOIN records option ON option.category = 'GameOptionUIMappers'
                AND option.key = 'GameOption_EndGameConditions_' || (way.value ->> '$.condition')
            LEFT JOIN texts sentence ON sentence.text_key = option.json ->> '$.Description' AND sentence.ordinal = 0 AND sentence.unfinished = 0
            WHERE way.field = 'victoryCondition' AND way.value ->> '$.path' IS NULL
            ORDER BY way.path
            """;

    /** The record of the options also names the technologies and the building that count. */
    private static final String WHAT_COUNTS = """
            SELECT DISTINCT counts.to_path FROM derived_links standard
            JOIN edges counts ON counts.from_path = standard.to_path AND counts.proof = 'proven' AND counts.to_path IS NOT NULL
            WHERE standard.field = 'victoryCondition' AND standard.place = '$.definition'
            """;

    /** The smaller of the Territories and of as many or more is always the Territories. */
    private static final Pattern RULE = Pattern.compile("""
            \\(\\(min\\((\\([1-9][\\d.]* × MapTerritoriesCount\\)|MapTerritoriesCount), MapTerritoriesCount\\) \\^ 0\\.5\\) \
            × \\((?<share>[\\d.]+) ÷ \\((?<plus>[\\d.]+) \\+ \\(MajorEmpiresCount \\^ 0\\.5\\)\\)\\)\\) \
            \\+ \\(\\(MapTerritoriesCount \\^ 0\\.5\\) × \\((?<always>[\\d.]+) ÷ (?<by>[\\d.]+)\\)\\)""");
    private static final Pattern HOLD = Pattern.compile("(\\d+) per Game Speed");
    private static final String TECHNOLOGIES = "AllResearchesDone";
    private static final String BUILDINGS = "WondersBuilt";
    private static final String VILLAGES = "PacifiedVillages";
    private static final String SHARED_VICTORY = "Treaty_SharedVictory";

    private record Hold(String rule) {}

    /** @param turnLimit only of the way that waits for the last turn */
    private record Way(String condition, @Nullable Hold turnsToHold, @Nullable Integer turnLimit) {}

    private record PathTraits(List<String> traits) {}

    private record Named(String path, String key, @Nullable String name, @Nullable String text) {}

    private final Export export;
    private final Catalogue catalogue;
    private final Factions factions;
    private final RichText texts;
    private final EffectReader effects;
    private final BadRecords bad;
    private final Map<String, Way> ways;
    private final Map<String, Map<String, String>> wayLinks;
    private final Map<String, TargetText> targets;
    private final List<Ref> whatCounts;

    WinningReader(Export export, Catalogue catalogue, Factions factions, RichText texts, EffectReader effects) {
        this.export = export;
        this.catalogue = catalogue;
        this.factions = factions;
        this.texts = texts;
        this.effects = effects;
        bad = export.bad();
        ways = export.field("victoryCondition", Way.class);
        wayLinks = export.links("victoryCondition");
        targets = export.field("targetText", TargetText.class);
        whatCounts = export.sql(WHAT_COUNTS).query(String.class).stream().flatMap(path -> catalogue.at(path).stream()).sorted(Ref.BY_NAME).toList();
    }

    Winning read(Things things, Cities cities, HeroRules heroes, WinningOver winningOver, List<Change> bribes, List<Difficulty> difficulties) {
        var tidefalls = new TidefallReader(export, catalogue, texts);
        var speeds = new SpeedReader(export, catalogue, factions, texts);
        Optional<Ref> shared = Optional.ofNullable(catalogue.byKey().get(SHARED_VICTORY));
        bad.reportIfNone("treaty for a shared victory", shared.stream());
        return new Winning(tidefalls.reckoning(things), turnsToHold(), paths(things, cities, pacifying(winningOver, bribes)),
                otherWays(), shared, tidefalls.maps(), tidefalls.deeds(things, heroes, winningOver),
                difficulties, speeds.speeds(), speeds.fixedPrices());
    }

    /** One number for all of them, so that the page can say it once. */
    private @Nullable Integer turnsToHold() {
        Set<String> rules = ways.values().stream().flatMap(way -> Stream.ofNullable(way.turnsToHold)).map(Hold::rule).collect(toSet());
        List<Integer> turns = rules.stream().filter(_ -> rules.size() == 1).map(HOLD::matcher).filter(Matcher::matches)
                .map(rule -> Integer.valueOf(rule.group(1))).toList();
        bad.reportIfNone("single number of turns for which to hold a victory condition", turns.stream());
        return turns.stream().findFirst().orElse(null);
    }

    private List<Path> paths(Things things, Cities cities, Pacifying pacifying) {
        Map<String, PathTraits> traits = export.field("victoryPath", PathTraits.class);
        Map<String, Map<String, String>> links = export.links("victoryPath");
        return traits.keySet().stream().sorted().flatMap(path -> bad.leaveOutIfBad(path, "victory path", () -> {
            Thing thing = things.find(catalogue.page(path).key()).orElseThrow();
            return new Path(thing.ref(), thing.text(), conditions(path, things, cities, pacifying),
                    IntStream.range(0, traits.get(path).traits.size())
                            .mapToObj(index -> trait(links.get(path).get("$.traits[" + index + "]"), things)).toList(), List.of());
        }).stream()).toList();
    }

    /** What several factions can have stands on the page of the minor factions. */
    private static Pacifying pacifying(WinningOver winningOver, List<Change> bribes) {
        Stream<Cheaper> rebuilding = Stream.ofNullable(winningOver.rebuilding()).flatMap(price -> price.changedBy().stream())
                .map(change -> new Cheaper(MinorFaction.Way.REBUILDING, change));
        List<Cheaper> cheaper = Stream.concat(bribes.stream().map(change -> new Cheaper(MinorFaction.Way.BRIBE, change)), rebuilding)
                .filter(one -> one.change().onlyFor().size() == 1 && one.change().times().compareTo(BigDecimal.ONE) < 0).toList();
        return new Pacifying(winningOver.cannotParley(), winningOver.cannotBribe(), winningOver.rebuilding() != null, cheaper);
    }

    private Trait trait(String path, Things things) {
        Thing trait = things.find(catalogue.page(path).key()).orElseThrow();
        List<Ref> opens = effects.given(path).stream().flatMap(gift -> catalogue.at(gift.target()).stream())
                .filter(gift -> gift.kind() == Kind.DISTRICT || gift.kind() == Kind.UNIT).distinct().toList();
        if (trait.effects().isEmpty() && opens.isEmpty()) {
            bad.report(path + " is a trait of a victory path, and the file does not say what it does.");
        }
        return new Trait(trait.ref(), trait.effects(), opens);
    }

    private List<Condition> conditions(String victoryPath, Things things, Cities cities, Pacifying pacifying) {
        return ways.keySet().stream().filter(path -> victoryPath.equals(wayLinks.getOrDefault(path, Map.of()).get("$.pathMapper")))
                .flatMap(path -> bad.leaveOutIfBad(path, "victory condition", () -> condition(path, things, cities, pacifying)).stream())
                .sorted(comparing(Condition::ref, Ref.BY_NAME)).toList();
    }

    private Condition condition(String path, Things things, Cities cities, Pacifying pacifying) {
        Ref ref = catalogue.page(path);
        String kind = ways.get(path).condition;
        Optional<TargetText> target = Optional.ofNullable(targets.get(path));
        Optional<ByMap> byMap = target.filter(TargetText::isOpen).map(this::byMap);
        @Nullable List<Piece> text = byMap.isPresent() ? texts.read(target.orElseThrow().beforeTheNumber()).orElseThrow()
                : things.find(ref.key()).orElseThrow().text().orElse(null);
        if (text == null) {
            bad.report(path + " is a victory condition, and the file does not say what it asks for.");
        }
        return new Condition(ref, text, byMap,
                kind.equals(TECHNOLOGIES) ? whatCounts.stream().filter(counts -> counts.kind() == Kind.TECHNOLOGY).toList() : List.of(),
                kind.equals(BUILDINGS) ? Optional.of(monument(target.orElseThrow(), cities)) : Optional.empty(),
                kind.equals(VILLAGES) ? Optional.of(pacifying) : Optional.empty());
    }

    private ByMap byMap(TargetText target) {
        Matcher rule = RULE.matcher(String.valueOf(target.parameters().getFirst().amount().rule()));
        if (!rule.matches()) {
            bad.report("The site does not understand how much a victory condition asks for: " + target.text());
        }
        return new ByMap(rule.matches() ? new Rule(new BigDecimal(rule.group("share")), new BigDecimal(rule.group("plus")),
                new BigDecimal(rule.group("always")).divide(new BigDecimal(rule.group("by")), MathContext.DECIMAL32)) : null,
                texts.read(target.behindTheNumber()).orElseThrow());
    }

    private Monument monument(TargetText target, Cities cities) {
        Ref building = whatCounts.stream().filter(counts -> counts.kind() == Kind.DISTRICT).findFirst().orElseThrow();
        int count = target.parameters().getFirst().amount().value();
        List<Cost> costs = cities.buildings().stream().filter(one -> one.ref().equals(building)).findFirst().orElseThrow().costs();
        List<Payment> price = costs.stream()
                .flatMap(cost -> priceOfEach(cost).stream().map(each -> new Payment(count * each, cost.currency()))).toList();
        return new Monument(building, count, price.size() == costs.size() ? price : null);
    }

    /** Also of a price that grows, as long as nothing that it counts is known: then only an effect can change it. */
    private static Optional<Integer> priceOfEach(Cost cost) {
        return cost.amount().or(() -> cost.grows().filter(grows -> grows.by().isEmpty()).map(Cost.Growth::from));
    }

    private List<OtherWay> otherWays() {
        return export.sql(OTHER_WAYS).query(Named.class).stream().flatMap(way -> bad.leaveOutIfBad(way.path, "way to win", () ->
                new OtherWay(way.key, texts.plain(way.name).orElseThrow(), texts.read(way.text), ways.get(way.path).turnLimit != null))
                .stream()).toList();
    }
}
