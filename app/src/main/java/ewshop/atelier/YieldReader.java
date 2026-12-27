package ewshop.atelier;

import static java.util.stream.Collectors.joining;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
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
    private static final Pattern WHOLE_NUMBER = Pattern.compile("\\+(\\d+)");

    private final Map<String, Token> tokens;

    YieldReader(Map<String, Token> tokens) {
        this.tokens = tokens;
    }

    List<Yield> in(List<EffectLine> lines) {
        return lines.stream().flatMap(line -> in(line).stream()).toList();
    }

    /** Several yields can stand behind one number: "+20% [Food] [Dust] per Level". */
    private List<Yield> in(EffectLine line) {
        String number = textOf(line.text().getFirst()).strip();
        List<Piece> behind = line.text().subList(1, line.text().size());
        if (!number.startsWith("+")) {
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
                return yields(kinds, number, Optional.of((words.group("when") + rest).replaceAll("\\s+", " ").strip()));
            }
        }
        return yields(kinds, number, Optional.empty());
    }

    /** The name can be missing. With another word behind it, such as "Food cost", the line is about something else. */
    private boolean isYield(String icon, String name) {
        return ICONS.containsKey(icon) && (name.isEmpty() || name.endsWith(tokens.get(icon).word()));
    }

    private static List<Yield> yields(List<Yield.Kind> kinds, String number, Optional<String> when) {
        Matcher whole = WHOLE_NUMBER.matcher(number);
        Optional<Integer> amount = whole.matches() ? Optional.of(Integer.valueOf(whole.group(1))) : Optional.empty();
        return kinds.stream().map(kind -> new Yield(kind, amount, when)).toList();
    }

    private static String textOf(Piece piece) {
        return piece.text().orElse("");
    }
}
