package ewshop.gamefile;

import static java.util.stream.Collectors.joining;

import ewshop.domain.EffectLine.Amount;
import ewshop.gamefile.EffectReader.Line;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * Where a tooltip does not say the amounts of the game's rules. Its lines are written by hand beside the rules, and a battle follows the
 * rules. Atelier has compared the two. An amount can have parts, "5 per Resilience + 3 per Might", and the tooltip has a line for each.
 *
 * @param holes   where the game itself shows {0}; absent when there is no such line
 * @param differs where the tooltip states another amount
 */
record TooltipAmounts(@Nullable List<Hole> holes, List<Difference> differs) {
    private static final String COUNTS = " per ";

    /**
     * @param line  its place in the tooltip, from 0
     * @param words the line with the whole amount in it; null when Atelier does not know the amount
     * @param value the amount alone
     * @param to    who gets it by the rules; null when that is not clear
     */
    record Hole(int line, @Nullable String words, @Nullable String value, @Nullable String to) {
        /** Not when the words promise something to the unit itself, and by the rules only others get it. */
        boolean canBeSaid() {
            return words != null && value != null && (to == null || to.startsWith("the unit ") || !words.contains("this Unit"));
        }
    }

    /**
     * @param effects the whole amount, also where only the line of one part is wrong. When the tooltip has the right amount of a wrong thing,
     *                it ends with the right one: "2 per Might, as Defense"
     */
    record Difference(int line, List<String> effects) {}

    Line[] correct(Line[] tooltip) {
        Line[] right = tooltip.clone();
        differs.forEach(difference -> putRight(difference, tooltip, right));
        if (holes != null) {
            holes.stream().filter(Hole::canBeSaid).forEach(hole -> fill(hole, tooltip, right));
        }
        return Arrays.stream(right).filter(Objects::nonNull).toArray(Line[]::new);
    }

    /** The lines of all its parts become one line. Beside the whole amount, each of them would look like more of it. */
    private static void putRight(Difference difference, Line[] tooltip, Line[] right) {
        String amount = String.join(", ", difference.effects);
        int first = difference.line;
        int last = difference.line;
        while (first > 0 && isAPart(tooltip[first - 1])) {
            first--;
        }
        while (last + 1 < tooltip.length && isAPart(tooltip[last + 1])) {
            last++;
        }
        if (last - first + 1 != parts(amount)) {
            first = difference.line;
            last = difference.line;
        }
        String said = Arrays.stream(tooltip, first, last + 1).map(Line::text).collect(joining("\n"));
        Arrays.fill(right, first, last + 1, null);
        right[first] = tooltip[first].saying(said, new Amount(Optional.empty(), amount));
    }

    /** The lines of its parts stand behind it. They would say it twice, and in the game's words often of somebody else. */
    private static void fill(Hole hole, Line[] tooltip, Line[] right) {
        right[hole.line] = tooltip[hole.line].filledWith(hole.words);
        int end = hole.line + 1 + parts(hole.value);
        for (int next = hole.line + 1; next < end && next < tooltip.length && isAPart(tooltip[next]); next++) {
            right[next] = null;
        }
    }

    private static int parts(String amount) {
        return amount.split(COUNTS, -1).length - 1;
    }

    private static boolean isAPart(Line line) {
        return line.text() != null && line.text().contains(COUNTS);
    }
}
