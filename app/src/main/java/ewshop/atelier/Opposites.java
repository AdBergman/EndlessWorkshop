package ewshop.atelier;

import ewshop.atelier.Conditions.Condition;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Compares conditions, as far as their words say it. Some never hold at once: "less than 2 Works" and "at least 2 Works". */
final class Opposites {
    private static final Pattern NUMBER = Pattern.compile("^([^\"]*?)\\b(?:(no)|(exactly|at least|at most|less than) ([\\d,]+))\\b([^\"]*)$");
    /** "Feudalism is not researched", and a task that "is done already" or "is not done yet". */
    private static final Pattern WORDS_OF_A_NO = Pattern.compile(" (not|yet|already)\\b");

    /** What is counted, and between which numbers it lies. */
    private record Range(String of, int from, int to) {}

    private Opposites() {}

    static boolean are(Condition one, Condition other) {
        if (!one.type().equals(other.type())) {
            return false;
        }
        if (one.absent().equals(other.absent())) {
            return areApart(range(one.plain()), range(other.plain()));
        }
        return one.type().equals(Condition.EARLIER_STEP) ? one.records().equals(other.records())
                : without(one).equals(without(other)) || areApart(range(one.plain()), range(other.plain()));
    }

    /** "Less than 3 Tidefalls" says all that "less than 4 Tidefalls" says. */
    static boolean saysMore(Condition one, Condition other) {
        Range here = range(one.plain());
        Range there = range(other.plain());
        return one.type().equals(other.type()) && here.of.equals(there.of) && !here.equals(there) && here.from >= there.from && here.to <= there.to;
    }

    private static String without(Condition condition) {
        return WORDS_OF_A_NO.matcher(condition.plain()).replaceAll("");
    }

    private static boolean areApart(Range one, Range other) {
        return one.of.equals(other.of) && (one.to < other.from || other.to < one.from);
    }

    private static Range range(String words) {
        Matcher found = NUMBER.matcher(words);
        if (!found.matches()) {
            return new Range(words, Integer.MIN_VALUE, Integer.MAX_VALUE);
        }
        // "No Tidefall has come yet" counts the same as "at least 2 Tidefalls have come".
        String of = found.group(1) + "#" + found.group(5).replaceAll("s? (has|have) ", " has ").replaceAll(" yet$", "");
        if (found.group(2) != null) {
            return new Range(of, 0, 0);
        }
        int number = Integer.parseInt(found.group(4).replace(",", ""));
        return switch (found.group(3)) {
            case "exactly" -> new Range(of, number, number);
            case "at least" -> new Range(of, number, Integer.MAX_VALUE);
            case "at most" -> new Range(of, Integer.MIN_VALUE, number);
            default -> new Range(of, Integer.MIN_VALUE, number - 1);
        };
    }
}
