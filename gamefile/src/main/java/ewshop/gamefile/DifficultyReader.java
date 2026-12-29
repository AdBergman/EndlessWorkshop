package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;

import com.fasterxml.jackson.annotation.JsonProperty;
import ewshop.domain.Winning.Difficulty;
import ewshop.domain.Winning.Growth;
import ewshop.domain.Winning.InCities;
import ewshop.domain.Winning.More;
import ewshop.domain.Winning.Peace;
import ewshop.domain.Winning.UnitBonus;
import ewshop.domain.Winning.Upkeep;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.MatchResult;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads how good the computer players are, which is chosen before a game. */
final class DifficultyReader {
    /** Two numbers of a difficulty stand only in the game's own record. */
    private static final String NAMED = """
            SELECT choice.path, choice.key, names.title AS name, names.description AS text,
                choice.json ->> '$.AISettings.GroundForcesCountFactor' AS armies,
                choice.json ->> '$.AISettings.IgnoreVisionForAttackingArmiesByOpportunity' AS sees_all
            FROM records choice JOIN names ON names.path = choice.path
            WHERE choice.path IN (SELECT path FROM derived_fields WHERE field = 'difficulty')
            """;

    private static final String PLAYERS = "human players";
    private static final String COMPUTER = "computer players";
    /** "+20% [Damage] Damage on Unit". The export has a line for Heroes and one for the others. */
    private static final Pattern UNIT_BONUS =
            Pattern.compile("(?<percent>[+-]\\d+)% \\[(?<of>Damage|Health|Experience)] .+ on (Hero |non-Hero )?Unit");
    /** "+((0.03 + 0.055 × Tidefalls so far) × 100)% Health on every Unit of the empire", and the share as "+(0.03 + 0.028 × …) Damage factor on …". */
    private static final Pattern GROWING_UNIT_BONUS = Pattern.compile("\\+\\(+(?<first>[\\d.]+) \\+ (?<more>[\\d.]+) × Tidefalls so far\\)"
            + "(?: × 100\\)%)? (\\[Experience] )?(?<of>Damage|Health|Experience)( factor| gain)? on every Unit of the empire");
    /** "+(((-0.03) + (-0.05) × Tidefalls so far) × 100)% [DustColored] Dust Upkeep on every Unit of the empire". */
    private static final Pattern LESS_UPKEEP = Pattern.compile("\\+\\(\\(\\(-(?<first>[\\d.]+)\\) \\+ \\(-(?<more>[\\d.]+)\\) × Tidefalls so far\\)"
            + " × 100\\)% \\[DustColored] .+ on every Unit of the empire");
    /** "+((0.02 × 1.5 ^ Era × 16 ÷ (the larger of 16 and Territories)) × 100)% [DustColored] Dust in every City of the empire". */
    private static final Pattern MORE = Pattern.compile("\\+\\(\\((?<share>[\\d.]+) × (?<perEra>[\\d.]+) \\^ Era × (?<territories>\\d+) ÷ "
            + "\\(the larger of \\k<territories> and Territories\\)\\) × 100\\)% \\[(?<of>\\w+)Colored] .+ in every City of the empire");
    /** "-20% [CultureColored] Influence on Cities". */
    private static final Pattern ALWAYS_MORE = Pattern.compile("(?<percent>[+-]\\d+)% \\[(?<of>\\w+)Colored] .+ on Cities");
    /** This changes no battle with a player. */
    private static final Pattern AGAINST_NO_PLAYER = Pattern.compile(".+, in battle against a minor faction.*");
    private static final List<Pattern> OF_THE_COMPUTER =
            List.of(UNIT_BONUS, GROWING_UNIT_BONUS, LESS_UPKEEP, MORE, ALWAYS_MORE, AGAINST_NO_PLAYER);

    /** The page names what costs the computer players less Industry, and has one number for all of it: Units, Districts and most Improvements. */
    private static final Set<String> COST_INDUSTRY =
            Set.of("Amplitude.Mercury.Data.Simulation.UnitDefinition", "Tag_District_Tier1", "Tag_DistrictImprovement_00");
    private static final Set<String> FOUNDATIONS = Set.of("Tag_District_Tier0");

    private record Named(String path, String key, String name, @Nullable String text, BigDecimal armies, boolean seesAll) {}

    /** @param ends null when it never does, or when there is none */
    private record PeaceRule(Boolean forced, @Nullable Integer ends) {}

    private record War(@Nullable Integer firstTurn) {}

    private record Limit(@Nullable Integer overHumans) {}

    private record Bonus(@JsonProperty("for") String who, List<String> lines) {}

    private record Rules(Integer level, PeaceRule peace, War war, Limit research, Limit territories, List<Bonus> bonuses) {
        Stream<String> lines(String who) {
            return bonuses.stream().filter(bonus -> bonus.who.equals(who)).flatMap(bonus -> bonus.lines.stream());
        }

        Stream<MatchResult> lines(String who, Pattern pattern) {
            return lines(who).map(pattern::matcher).filter(Matcher::matches).map(Matcher::toMatchResult);
        }
    }

    private record Target(List<String> names) {}

    /** @param value what the price is multiplied with */
    private record CostChange(String costType, String operation, BigDecimal value, Target target) {}

    private final Export export;
    private final RichText texts;
    private final BadRecords bad;
    private final Map<String, Rules> rules;
    private final Map<String, CostChange> costChanges;
    private final Map<String, Map<String, String>> links;

    DifficultyReader(Export export, RichText texts) {
        this.export = export;
        this.texts = texts;
        bad = export.bad();
        rules = export.field("difficulty", Rules.class);
        costChanges = export.field("costModifier", CostChange.class);
        links = export.links("difficulty");
    }

    /** The easiest first. */
    List<Difficulty> read() {
        List<Difficulty> read = export.sql(NAMED).query(Named.class).list().stream().filter(one -> rules.containsKey(one.path))
                .sorted(comparing(one -> rules.get(one.path).level))
                .flatMap(one -> bad.leaveOutIfBad(one.path, "difficulty", () -> difficulty(one, rules.get(one.path))).stream()).toList();
        reportMissing(read);
        return read;
    }

    private void reportMissing(List<Difficulty> read) {
        reportNotShown(COMPUTER, OF_THE_COMPUTER);
        reportNotShown(PLAYERS, List.of(UNIT_BONUS));
        bad.reportIfNone("difficulty with more Industry and Dust for the computer players",
                read.stream().filter(one -> one.cities().industryAndDust().isPresent()));
        bad.reportIfNone("difficulty with lower prices for the computer players",
                read.stream().filter(one -> one.lessIndustry().isPresent() && one.lessInfluence().isPresent()));
        bad.reportIfNone("difficulty with a bonus for the units of a player", read.stream().filter(one -> one.yourUnits().isPresent()));
        bad.reportIfNone("difficulty with more for the units of the computer players after each Tidefall",
                read.stream().filter(one -> one.theirUnits().flatMap(UnitBonus::eachTidefall).isPresent()));
    }

    private void reportNotShown(String who, List<Pattern> shown) {
        rules.forEach((path, one) -> one.lines(who).filter(line -> shown.stream().noneMatch(pattern -> pattern.matcher(line).matches()))
                .forEach(line -> bad.report(path + " gives the " + who + " something that the site does not show: " + line)));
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
                .cities(inCities(rules))
                .lessIndustry(less(named.path, rules, "Production", COST_INDUSTRY))
                .lessInfluence(less(named.path, rules, "Influence", FOUNDATIONS))
                .yourUnits(unitBonus(rules, PLAYERS))
                .theirUnits(unitBonus(rules, COMPUTER).or(() -> growingUnitBonus(rules)))
                .lessUpkeep(OneNumber.of(rules.lines(COMPUTER, LESS_UPKEEP).map(line -> new Upkeep(share(line.group("first")), share(line.group("more"))))))
                .build();
    }

    /** The export has the same rule for Industry and for Dust. If that ever changes, the page needs two rows. */
    private static InCities inCities(Rules rules) {
        return new InCities(more(rules, "Industry", "Dust"), more(rules, "Science"), more(rules, "Culture"), more(rules, "Food"),
                more(rules, "PublicOrder"));
    }

    private static Optional<More> more(Rules rules, String... of) {
        Stream<More> growing = rules.lines(COMPUTER, MORE).filter(line -> List.of(of).contains(line.group("of")))
                .map(line -> More.of(new BigDecimal(line.group("share")), new BigDecimal(line.group("perEra")), Integer.parseInt(line.group("territories"))));
        Stream<More> always = rules.lines(COMPUTER, ALWAYS_MORE).filter(line -> List.of(of).contains(line.group("of")))
                .map(line -> More.always(Integer.parseInt(line.group("percent"))));
        return OneNumber.of(Stream.concat(growing, always));
    }

    /** How many percent less the computer players pay for exactly these things. */
    private Optional<Integer> less(String path, Rules rules, String costType, Set<String> things) {
        List<CostChange> found = IntStream.range(0, rules.bonuses.size()).filter(index -> rules.bonuses.get(index).who.equals(COMPUTER))
                .mapToObj(index -> costChanges.get(links.getOrDefault(path, Map.of()).get("$.bonuses[" + index + "].record")))
                .filter(Objects::nonNull).filter(change -> change.costType.equals(costType)).toList();
        if (!found.isEmpty() && !found.stream().flatMap(change -> change.target.names.stream()).toList().containsAll(things)
                || found.stream().anyMatch(change -> !change.operation.equals("multiply") || !things.containsAll(change.target.names))) {
            throw new IllegalStateException("changes prices in another way than the page says: " + found);
        }
        return OneNumber.of(found.stream().map(change -> BigDecimal.ONE.subtract(change.value).movePointRight(2).intValueExact()));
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
                first.get("Damage"), first.get("Health"), Optional.ofNullable(first.get("Experience")),
                Optional.of(new Growth(more.get("Damage"), more.get("Health"), Optional.ofNullable(more.get("Experience"))))));
    }

    /** By what they are a bonus of. */
    private static Map<String, BigDecimal> percents(Stream<MatchResult> lines, Function<MatchResult, BigDecimal> percent) {
        return lines.collect(toMap(line -> line.group("of"), percent, (first, second) -> OneNumber.of(Stream.of(first, second)).orElseThrow()));
    }

    /** A share of 0.03 is 3 percent. */
    private static BigDecimal share(String share) {
        return new BigDecimal(share).movePointRight(2);
    }
}
