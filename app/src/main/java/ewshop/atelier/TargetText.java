package ewshop.atelier;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * What a deed or a condition of a victory asks for.
 *
 * @param text       the game's text with its numbers. One that depends on the game is still a hole: "Control {0} Territories"
 * @param parameters the numbers, in the order of the holes
 */
record TargetText(String text, List<Parameter> parameters) {
    record Parameter(Amount amount) {}

    /** One of the two. */
    record Amount(@Nullable Integer value, @Nullable String rule) {}
}
