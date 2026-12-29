package ewshop.gamefile;

import static java.util.stream.Collectors.joining;

import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.Change;
import ewshop.domain.EffectLine.How;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * What a line does to the yields of an empire. The export has a key beside each line, but that is not enough: some lines with the key of Dust
 * say that roads are built, and others take away. So this reads the line itself: "+2", the icon of a yield, its name, and what stands behind it.
 */
final class YieldReader {
    private static final Map<String, Yield.Kind> ICONS = Map.of(
            "CultureColored", Yield.Kind.INFLUENCE, "DustColored", Yield.Kind.DUST, "FoodColored", Yield.Kind.FOOD,
            "FortificationColored", Yield.Kind.FORTIFICATION, "IndustryColored", Yield.Kind.INDUSTRY,
            "PublicOrderColored", Yield.Kind.APPROVAL, "ScienceColored", Yield.Kind.SCIENCE);
    /** "+2", "-25%", or a formula, "+(2 × level)". With more words it counts something else, "+1 Moth". */
    private static final Pattern NUMBER = Pattern.compile("[+-](?:\\(.*\\)|[\\d.,]+%?)");
    private static final Pattern WHOLE_NUMBER = Pattern.compile("[+-]\\d+");
    private static final Pattern NAME_AND_REST = Pattern.compile(
            "\\s*(?<name>.*?)\\s*(?<rest>\\b(?:for|if|in|on|per|when|to|production|reward|costs?|consumption|Upkeep|Penalty)\\b.*)?");
    /** What an empire pays, or loses like "-50% Approval Penalty from Overexpansion". */
    private static final Pattern BETTER_WITH_LESS = Pattern.compile("\\b(?:costs?|consumption|Upkeep|buyout|Penalty)\\b");

    /**
     * @param number as it is written, "+20%"
     * @param kinds  several can stand behind one number: "+20% [Food] [Dust] per Level"
     * @param rest   when or where, "per Moth", what for, "reward from Raze", or that it is a price, "cost on Barns"
     */
    private record Reading(String number, List<Yield.Kind> kinds, Optional<String> rest) {
        boolean isLess() {
            return number.startsWith("-");
        }

        boolean isLoss() {
            return rest.filter(BETTER_WITH_LESS.asPredicate()).isPresent();
        }

        How how() {
            if (isLoss()) {
                return isLess() ? How.SAVES : How.TAKES;
            }
            return isLess() ? How.TAKES : How.GIVES;
        }
    }

    private final Map<String, Token> tokens;
    private final Optional<String> perLevel;

    /** @param words the words that the game explains, by key */
    YieldReader(Map<String, Token> tokens, Map<String, Ref> words) {
        this.tokens = tokens;
        perLevel = Optional.ofNullable(words.get("GameDistrictLevel")).map(level -> "per " + level.name());
    }

    /** Whether the line gives, saves or takes, and of what. */
    Optional<Change> change(List<Piece> text) {
        return read(text).map(reading -> new Change(reading.how(), reading.kinds));
    }

    /** @param districts those that the line names */
    List<Yield> in(EffectLine line, List<Ref> districts) {
        return changesIn(line, districts, reading -> reading.how() == How.GIVES);
    }

    /** The same, and what the line takes away. */
    List<Yield> changesIn(EffectLine line, List<Ref> districts) {
        return changesIn(line, districts, reading -> !reading.isLoss());
    }

    private List<Yield> changesIn(EffectLine line, List<Ref> districts, Predicate<Reading> wanted) {
        return read(line.text()).filter(wanted).stream().flatMap(reading -> {
            Optional<Integer> amount = Optional.of(reading.number).filter(WHOLE_NUMBER.asMatchPredicate()).map(Integer::valueOf);
            boolean isPerLevel = reading.rest.isPresent() && reading.rest.equals(perLevel);
            return reading.kinds.stream().map(kind -> new Yield(kind, amount, reading.rest, isPerLevel, districts));
        }).toList();
    }

    private Optional<Reading> read(List<Piece> text) {
        String number = textOf(text.getFirst()).strip();
        List<Piece> behind = text.subList(1, text.size());
        if (behind.isEmpty() || !NUMBER.matcher(number).matches()) {
            return Optional.empty();
        }
        var kinds = new ArrayList<Yield.Kind>();
        for (int index = 0; index < behind.size(); index++) {
            Matcher words = NAME_AND_REST.matcher(textOf(behind.get(index)));
            String icon = behind.get(index).icon().orElse("");
            if (!words.matches() || !isYield(icon, words.group("name"))) {
                return Optional.empty();
            }
            kinds.add(ICONS.get(icon));
            if (words.group("rest") != null) {
                String after = behind.stream().skip(index + 1).map(YieldReader::textOf).collect(joining());
                return Optional.of(new Reading(number, kinds, Optional.of((words.group("rest") + after).replaceAll("\\s+", " ").strip())));
            }
        }
        return Optional.of(new Reading(number, kinds, Optional.empty()));
    }

    /** The name can be missing. With another word behind it, such as "Fortification damaged on Unit", the line is about something else. */
    private boolean isYield(String icon, String name) {
        return ICONS.containsKey(icon) && (name.isEmpty() || name.endsWith(tokens.get(icon).word()));
    }

    private static String textOf(Piece piece) {
        return piece.text().orElse("");
    }
}
