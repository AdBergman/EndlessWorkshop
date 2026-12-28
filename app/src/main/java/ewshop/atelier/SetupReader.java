package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;

import com.fasterxml.jackson.annotation.JsonProperty;
import ewshop.core.Winning.Difficulty;
import ewshop.core.Winning.Growth;
import ewshop.core.Winning.More;
import ewshop.core.Winning.Peace;
import ewshop.core.Winning.Speed;
import ewshop.core.Winning.UnitBonus;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what is chosen before a game: how good the computer players are, and the speed. */
final class SetupReader {
    /** Two numbers of a difficulty stand only in the game's own record. */
    private static final String NAMED = """
            SELECT choice.path, choice.key, names.title AS name, names.description AS text,
                choice.json ->> '$.AISettings.GroundForcesCountFactor' AS armies,
                choice.json ->> '$.AISettings.IgnoreVisionForAttackingArmiesByOpportunity' AS sees_all
            FROM records choice JOIN names ON names.path = choice.path
            WHERE choice.path IN (SELECT path FROM derived_fields WHERE field = :field)
            """;

    private static final String PLAYERS = "human players";
    private static final String COMPUTER = "computer players";
    /** "+20% [Damage] Damage on Unit". The export has a line for Heroes and one for the others. A bonus against some enemies only is no match. */
    private static final Pattern UNIT_BONUS =
            Pattern.compile("(?<percent>[+-]\\d+)% \\[(?<of>Damage|Health|Experience)] .+ on (Hero |non-Hero )?Unit");
    /** "+((0.03 + 0.055 × Tidefalls so far) × 100)% Health on every Unit of the empire", and the share as "+(0.03 + 0.028 × …) Damage factor on …". */
    private static final Pattern GROWING_UNIT_BONUS = Pattern.compile("\\+\\(+(?<first>[\\d.]+) \\+ (?<more>[\\d.]+) × Tidefalls so far\\)"
            + "(?: × 100\\)%)? (?<of>Damage|Health)( factor)? on every Unit of the empire");
    /** "+((0.02 × 1.5 ^ Era × 16 ÷ (the larger of 16 and Territories)) × 100)% [DustColored] Dust in every City of the empire". */
    private static final Pattern MORE = Pattern.compile("\\+\\(\\((?<share>[\\d.]+) × (?<perEra>[\\d.]+) \\^ Era × (?<territories>\\d+) ÷ "
            + "\\(the larger of \\k<territories> and Territories\\)\\) × 100\\)% \\[(Industry|Dust)Colored] .+ in every City of the empire");

    /** The page says "all prices", so these must agree. */
    private static final List<String> PRICES = List.of("ProductionCostMultiplier", "MoneyInstantCostMultiplier", "InfluenceInstantCostMultiplier",
            "CadaversInstantCostMultiplier", "LuxuryCostMultiplier", "StrategicCostMultiplier", "TechnologyCostMultiplier",
            "PopulationCostMultiplier");

    private record Named(String path, String key, String name, @Nullable String text, @Nullable BigDecimal armies, @Nullable Boolean seesAll) {}

    /** @param ends null when it never does, or when there is none */
    private record PeaceRule(Boolean forced, @Nullable Integer ends) {}

    private record War(@Nullable Integer firstTurn) {}

    private record Limit(@Nullable Integer overHumans) {}

    private record Bonus(@JsonProperty("for") String who, List<String> lines) {}

    private record Rules(Integer level, PeaceRule peace, War war, Limit research, Limit territories, List<Bonus> bonuses) {
        Stream<MatchResult> lines(String who, Pattern pattern) {
            return bonuses.stream().filter(bonus -> bonus.who.equals(who)).flatMap(bonus -> bonus.lines.stream())
                    .flatMap(line -> pattern.matcher(line).results());
        }
    }

    /** One of the two. */
    private record Change(String field, @Nullable BigDecimal factor, @Nullable Integer turns) {}

    private record SpeedRules(String choice, Integer lastTurn, List<Change> changes) {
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

    private final Export export;
    private final RichText texts;
    private final BadRecords bad;

    SetupReader(Export export, RichText texts) {
        this.export = export;
        this.texts = texts;
        bad = export.bad();
    }

    List<Difficulty> difficulties() {
        Map<String, Rules> rules = export.field("difficulty", Rules.class);
        List<Difficulty> read = named("difficulty", rules).sorted(comparing(one -> rules.get(one.path).level))
                .flatMap(one -> bad.leaveOutIfBad(one.path, "difficulty", () -> difficulty(one, rules.get(one.path))).stream()).toList();
        bad.reportIfNone("difficulty with more Industry and Dust for the computer players", read.stream().filter(one -> one.more().isPresent()));
        bad.reportIfNone("difficulty with a bonus for the units of a player", read.stream().filter(one -> one.yourUnits().isPresent()));
        bad.reportIfNone("difficulty with more for the units of the computer players after each Tidefall",
                read.stream().filter(one -> one.theirUnits().flatMap(UnitBonus::eachTidefall).isPresent()));
        return read;
    }

    private Stream<Named> named(String field, Map<String, ?> known) {
        return export.sql(NAMED).param("field", field).query(Named.class).list().stream().filter(one -> known.containsKey(one.path));
    }

    private Difficulty difficulty(Named named, Rules rules) {
        return Difficulty.builder()
                .key(named.key)
                .name(texts.plain(named.name).orElseThrow())
                .text(texts.read(named.text))
                .peace(rules.peace.forced ? Optional.of(new Peace(Optional.ofNullable(rules.peace.ends))) : Optional.empty())
                .warFromTurn(Optional.ofNullable(rules.war.firstTurn))
                .technologies(Optional.ofNullable(rules.research.overHumans))
                .territories(Optional.ofNullable(rules.territories.overHumans))
                .armies(named.armies.setScale(2, RoundingMode.HALF_UP).stripTrailingZeros())
                .seesAll(named.seesAll)
                .more(more(rules))
                .yourUnits(unitBonus(rules, PLAYERS))
                .theirUnits(unitBonus(rules, COMPUTER).or(() -> growingUnitBonus(rules)))
                .build();
    }

    /** The export has the same rule for Industry and for Dust. If that ever changes, the page needs two rows. */
    private static Optional<More> more(Rules rules) {
        List<More> found = rules.lines(COMPUTER, MORE).map(line -> More.of(new BigDecimal(line.group("share")), new BigDecimal(line.group("perEra")),
                Integer.parseInt(line.group("territories")))).distinct().toList();
        return one(found);
    }

    private static Optional<UnitBonus> unitBonus(Rules rules, String who) {
        Map<String, BigDecimal> percents = percents(rules.lines(who, UNIT_BONUS), line -> new BigDecimal(line.group("percent")));
        return percents.isEmpty() ? Optional.empty() : Optional.of(new UnitBonus(
                percents.get("Damage"), percents.get("Health"), Optional.ofNullable(percents.get("Experience")), Optional.empty()));
    }

    private static Optional<UnitBonus> growingUnitBonus(Rules rules) {
        Map<String, BigDecimal> first = percents(rules.lines(COMPUTER, GROWING_UNIT_BONUS), line -> share(line.group("first")));
        Map<String, BigDecimal> more = percents(rules.lines(COMPUTER, GROWING_UNIT_BONUS), line -> share(line.group("more")));
        return first.isEmpty() ? Optional.empty() : Optional.of(new UnitBonus(
                first.get("Damage"), first.get("Health"), Optional.empty(), Optional.of(new Growth(more.get("Damage"), more.get("Health")))));
    }

    /** By what they are a bonus of. */
    private static Map<String, BigDecimal> percents(Stream<MatchResult> lines, Function<MatchResult, BigDecimal> percent) {
        return lines.collect(toMap(line -> line.group("of"), percent,
                (first, second) -> one(Stream.of(first, second).distinct().toList()).orElseThrow()));
    }

    /** A share of 0.03 is 3 percent. */
    private static BigDecimal share(String share) {
        return new BigDecimal(share).movePointRight(2);
    }

    private static <T> Optional<T> one(List<T> found) {
        if (found.size() > 1) {
            throw new IllegalStateException("has more than one number where the page shows one: " + found);
        }
        return found.stream().findFirst();
    }

    /** Without the speeds that nobody can choose. */
    List<Speed> speeds() {
        Map<String, SpeedRules> rules = export.field("gameSpeed", SpeedRules.class);
        return named("gameSpeed", rules).filter(one -> rules.get(one.path).isOffered()).sorted(comparing(one -> rules.get(one.path).lastTurn))
                .flatMap(one -> bad.leaveOutIfBad(one.path, "game speed", () -> speed(one, rules.get(one.path))).stream()).toList();
    }

    private Speed speed(Named named, SpeedRules rules) {
        return Speed.builder()
                .key(named.key)
                .name(texts.plain(named.name).orElseThrow())
                .lastTurn(rules.lastTurn)
                .prices(one(PRICES.stream().map(rules::factor).distinct().toList()).orElseThrow())
                .tidefalls(rules.factor("RecessTurnMultiplier"))
                .hold(rules.factor("DefaultGameSpeedMultiplier"))
                .statuses(rules.factor("StatusDurationMultiplier"))
                .turnsWithoutCapital(rules.change("EliminationCountdownDurationForNoMoreAssets").turns)
                .turnsWithoutDust(rules.change("EliminationCountdownDurationForBankruptcy").turns)
                .build();
    }
}
