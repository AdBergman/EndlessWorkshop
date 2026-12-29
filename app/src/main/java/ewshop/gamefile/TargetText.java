package ewshop.gamefile;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * What a deed or a condition of a victory asks for.
 *
 * @param text       the game's text with its numbers. One that depends on the game is still a hole: "Control {0} Territories"
 * @param parameters the numbers, in the order of the holes
 */
record TargetText(String text, List<Parameter> parameters) {
    private static final String HOLE = "{0}";

    record Parameter(Amount amount) {}

    /** One of the two. */
    record Amount(@Nullable Integer value, @Nullable String rule) {}

    /** The number is not the same in every game, so the text still has a hole for it. */
    boolean isOpen() {
        return text.contains(HOLE);
    }

    String beforeTheNumber() {
        return text.substring(0, text.indexOf(HOLE));
    }

    String behindTheNumber() {
        return text.substring(text.indexOf(HOLE) + HOLE.length());
    }

    /** For where nobody has said on which map he plays. */
    String inWords() {
        return isOpen() ? beforeTheNumber() + "a number of" + behindTheNumber() + " How many depends on the map and the number of empires." : text;
    }
}
