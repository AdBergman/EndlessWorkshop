package ewshop.gamefile;

import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.How;
import ewshop.domain.quest.Amount;
import ewshop.domain.quest.Outcome.Sort;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** Whether what an answer brings is good for the player. A wrong sign here costs him his game, so where the file does not say it, nothing is said. */
final class GainOrLoss {
    private static final Map<String, Boolean> POLARITIES = Map.of("Bonus", true, "Malus", false);
    private static final Set<Sort> GAINS = Set.of(Sort.EQUIPMENT, Sort.TECHNOLOGY, Sort.UNLOCK, Sort.COUNCIL_SEAT, Sort.PACIFICATION, Sort.ARMY,
            Sort.UNIT_JOINS, Sort.HERO_JOINS, Sort.HERO_LEVEL, Sort.NOTABLE_JOINS, Sort.VISION);
    private static final Set<Sort> LOSSES = Set.of(Sort.ENEMY_ARMY, Sort.UNIT_DIES, Sort.NOTABLE_LOST, Sort.COUNCILOR_LOST, Sort.TILE_STERILE);
    /** Their amount says it. */
    private static final Set<Sort> COUNTED = Set.of(Sort.AMOUNT, Sort.POPULATION, Sort.EXPERIENCE, Sort.HEALTH);
    private static final List<String> SAY_MORE = List.of("Gains", "Adds");
    private static final List<String> SAY_LESS = List.of("Loses", "Minimizes", "cannot");
    /** Of these less is better. */
    private static final List<String> BURDENS = List.of("cost", "Upkeep", "consumption", "Penalty", "odds");
    static final List<String> WORDS = Stream.of(SAY_MORE, SAY_LESS, BURDENS).flatMap(List::stream).toList();
    private static final Pattern MORE = Pattern.compile("\\+\\d|" + anyOf(SAY_MORE));
    private static final Pattern LESS = Pattern.compile("-\\d|" + anyOf(SAY_LESS));
    private static final Pattern BURDEN = Pattern.compile("(?i)" + anyOf(BURDENS));

    private record Polarity(String polarity) {}

    private final Map<String, Polarity> polarities;

    GainOrLoss(Export export) {
        polarities = export.field("statusPolarity", Polarity.class);
    }

    /**
     * @param records that the outcome is about
     * @param does    its lines
     * @return empty where nobody can tell
     */
    Optional<Boolean> isGain(Sort sort, List<String> records, Optional<Amount> amount, List<EffectLine> does) {
        if (sort == Sort.NOTABLE_JOINS && takesOnly(does)) {
            return Optional.of(false);
        }
        if (GAINS.contains(sort)) {
            return Optional.of(true);
        }
        if (LOSSES.contains(sort)) {
            return Optional.of(false);
        }
        if (COUNTED.contains(sort)) {
            return amount.map(many -> !many.takesAway());
        }
        return switch (sort) {
            case PRICE_CHANGE -> amount.map(Amount::takesAway);
            case STATUS -> isGood(records.getFirst());
            case STATUS_ENDS -> isGood(records.getFirst()).map(good -> !good);
            case TRAIT, EMPIRE_EFFECT -> takesOnly(does) ? Optional.of(false) : isGood(does);
            default -> Optional.empty();
        };
    }

    static boolean isMixed(List<EffectLine> lines) {
        return lines.stream().anyMatch(GainOrLoss::isGain) && lines.stream().anyMatch(GainOrLoss::isLoss);
    }

    /** What a line does to a yield is known. For everything else, such as Might or Titanium, its words say it. */
    static boolean isLoss(EffectLine line) {
        return line.change().map(change -> change.how() == How.TAKES).orElseGet(() -> says(isBurden(line) ? MORE : LESS, line));
    }

    private static boolean isGain(EffectLine line) {
        return line.change().map(change -> change.how() != How.TAKES).orElseGet(() -> says(isBurden(line) ? LESS : MORE, line));
    }

    private static boolean isBurden(EffectLine line) {
        return says(BURDEN, line);
    }

    private static String anyOf(List<String> words) {
        return "\\b(" + String.join("|", words) + ")\\b";
    }

    private static boolean says(Pattern pattern, EffectLine line) {
        return pattern.matcher(line.rightWords()).find();
    }

    private static boolean takesOnly(List<EffectLine> lines) {
        List<EffectLine> saying = lines.stream().filter(not(EffectLine::endsWithColon)).toList();
        return !saying.isEmpty() && saying.stream().allMatch(GainOrLoss::isLoss);
    }

    /** Only where all lines say the same. */
    private static Optional<Boolean> isGood(List<EffectLine> lines) {
        Set<Optional<Boolean>> found = lines.stream().filter(not(EffectLine::endsWithColon))
                .map(line -> line.change().map(change -> change.how() != How.TAKES)).collect(toSet());
        return found.size() == 1 ? found.iterator().next() : Optional.empty();
    }

    private Optional<Boolean> isGood(String status) {
        return Optional.ofNullable(polarities.get(status)).map(polarity -> POLARITIES.get(polarity.polarity));
    }
}
