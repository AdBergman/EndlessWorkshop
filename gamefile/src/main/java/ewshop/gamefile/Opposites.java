package ewshop.gamefile;

import ewshop.gamefile.Conditions.Condition;
import java.util.regex.Pattern;

/** Conditions that never hold at once, as far as their words say it: "less than 2 Works" and "at least 2 Works". */
final class Opposites {
    /** "Feudalism is not researched", and a task that "is done already" or "is not done yet". */
    private static final Pattern WORDS_OF_A_NO = Pattern.compile(" (not|yet|already)\\b");

    private Opposites() {}

    static boolean are(Condition one, Condition other) {
        if (!one.type().equals(other.type())) {
            return false;
        }
        if (one.absent().equals(other.absent())) {
            return areApart(one, other);
        }
        return one.type().equals(Condition.EARLIER_STEP) ? one.records().equals(other.records())
                : without(one).equals(without(other)) || areApart(one, other);
    }

    private static String without(Condition condition) {
        return WORDS_OF_A_NO.matcher(condition.plain()).replaceAll("");
    }

    private static boolean areApart(Condition one, Condition other) {
        return Range.in(one.plain()).flatMap(here -> Range.in(other.plain()).filter(here::isApartFrom)).isPresent();
    }
}
