package ewshop.gamefile;

import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * What a sentence counts, and between which numbers that lies: "you have at least 15 Battles Won".
 *
 * @param before what stands before the number: "you have "
 * @param words  the number itself: "at least 15"
 * @param after  what stands behind it: " Battles Won"
 */
record Range(String before, String words, int from, int to, String after) {
    private static final String NUMBER = "([\\d,]+)";
    private static final Pattern COUNTS = Pattern.compile("^([^\"]*?)\\b((no)|(exactly|at least|more than|at most|less than) " + NUMBER + "|"
            + NUMBER + " to " + NUMBER + ")\\b([^\"]*)$");

    static Optional<Range> in(String sentence) {
        return Optional.of(COUNTS.matcher(sentence)).filter(Matcher::matches).map(Range::found);
    }

    private static Range found(Matcher found) {
        List<Integer> ends = found.group(3) != null ? List.of(0, 0)
                : found.group(4) == null ? List.of(number(found.group(6)), number(found.group(7))) : ends(found.group(4), number(found.group(5)));
        return new Range(found.group(1), found.group(2), ends.getFirst(), ends.getLast(), found.group(8));
    }

    private static List<Integer> ends(String word, int number) {
        return switch (word) {
            case "exactly" -> List.of(number, number);
            case "at least" -> List.of(number, Integer.MAX_VALUE);
            case "more than" -> List.of(number + 1, Integer.MAX_VALUE);
            case "at most" -> List.of(Integer.MIN_VALUE, number);
            default -> List.of(Integer.MIN_VALUE, number - 1);
        };
    }

    private static int number(String digits) {
        return Integer.parseInt(digits.replace(",", ""));
    }

    /** "No Tidefall has come yet" counts the same as "at least 2 Tidefalls have come". */
    String what() {
        return before + "#" + after.replaceAll("s? (has|have) ", " has ").replaceAll(" yet$", "");
    }

    boolean isApartFrom(Range other) {
        return what().equals(other.what()) && (to < other.from || other.to < from);
    }

    /** "Less than 3 Tidefalls" says all that "less than 4 Tidefalls" says. */
    boolean isWithin(Range other) {
        return what().equals(other.what()) && from >= other.from && to <= other.to;
    }
}
