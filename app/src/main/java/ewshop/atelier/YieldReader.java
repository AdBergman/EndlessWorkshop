package ewshop.atelier;

import static java.util.stream.Collectors.joining;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Yield;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * What a line gives, as a number. The export has a key beside each line, but that is not enough: some lines with the key of Dust say that
 * roads are built, and others take away. So this reads the line itself: "+2", the icon of a yield, its name, and what it depends on.
 */
final class YieldReader {
    private static final Map<String, Yield.Kind> ICONS = Map.of(
            "CultureColored", Yield.Kind.INFLUENCE, "DustColored", Yield.Kind.DUST, "FoodColored", Yield.Kind.FOOD,
            "FortificationColored", Yield.Kind.FORTIFICATION, "IndustryColored", Yield.Kind.INDUSTRY,
            "PublicOrderColored", Yield.Kind.APPROVAL, "ScienceColored", Yield.Kind.SCIENCE);
    private static final Pattern NAME_AND_CONDITION = Pattern.compile("\\s*(?<name>.*?)\\s*(?<when>\\b(?:for|if|in|on|per)\\b.*)?");
    private static final Pattern WHOLE_NUMBER = Pattern.compile("[+-]\\d+");
    private static final Pattern SHARE_LESS = Pattern.compile("-\\d+%");
    private static final Pattern TO_PAY = Pattern.compile("(cost|consumption|Upkeep)\\b.*");

    private final Map<String, Token> tokens;
    private final Optional<String> perLevel;

    /** @param words the words that the game explains, by key */
    YieldReader(Map<String, Token> tokens, Map<String, Ref> words) {
        this.tokens = tokens;
        perLevel = Optional.ofNullable(words.get("GameDistrictLevel")).map(level -> "per " + level.name());
    }

    /** @param districts those that the line names */
    List<Yield> in(EffectLine line, List<Ref> districts) {
        return textOf(line.text().getFirst()).startsWith("+") ? changesIn(line, districts) : List.of();
    }

    /** The same, and what the line takes away. Several yields can stand behind one number: "+20% [Food] [Dust] per Level". */
    List<Yield> changesIn(EffectLine line, List<Ref> districts) {
        String number = textOf(line.text().getFirst()).strip();
        List<Piece> behind = line.text().subList(1, line.text().size());
        if (!number.startsWith("+") && !number.startsWith("-")) {
            return List.of();
        }
        var kinds = new ArrayList<Yield.Kind>();
        for (int index = 0; index < behind.size(); index++) {
            Matcher words = NAME_AND_CONDITION.matcher(textOf(behind.get(index)));
            String icon = behind.get(index).icon().orElse("");
            if (!words.matches() || !isYield(icon, words.group("name"))) {
                return List.of();
            }
            kinds.add(ICONS.get(icon));
            if (words.group("when") != null) {
                String rest = behind.stream().skip(index + 1).map(YieldReader::textOf).collect(joining());
                return yields(kinds, number, Optional.of((words.group("when") + rest).replaceAll("\\s+", " ").strip()), districts);
            }
        }
        return yields(kinds, number, Optional.empty(), districts);
    }

    /** The name can be missing. With another word behind it, such as "Food cost", the line is about something else. */
    private boolean isYield(String icon, String name) {
        return ICONS.containsKey(icon) && (name.isEmpty() || name.endsWith(tokens.get(icon).word()));
    }

    private List<Yield> yields(List<Yield.Kind> kinds, String number, Optional<String> when, List<Ref> districts) {
        Optional<Integer> amount = Optional.of(number).filter(WHOLE_NUMBER.asMatchPredicate()).map(Integer::valueOf);
        boolean isPerLevel = when.isPresent() && when.equals(perLevel);
        return kinds.stream().map(kind -> new Yield(kind, amount, when, isPerLevel, districts)).toList();
    }

    /** What has to be paid in a yield, and is less with this line: "-25% [Industry] Industry cost on District". */
    Optional<Yield.Kind> savedBy(EffectLine line) {
        if (line.text().size() < 2 || !SHARE_LESS.matcher(textOf(line.text().getFirst()).strip()).matches()) {
            return Optional.empty();
        }
        Piece paid = line.text().get(1);
        String icon = paid.icon().orElse("");
        return Optional.ofNullable(ICONS.get(icon)).filter(_ -> {
            String words = textOf(paid).strip();
            String name = tokens.get(icon).word();
            return words.startsWith(name + " ") && TO_PAY.matcher(words.substring(name.length()).strip()).matches();
        });
    }

    private static String textOf(Piece piece) {
        return piece.text().orElse("");
    }
}
