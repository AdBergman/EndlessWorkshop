package ewshop.core.faction;

import java.util.List;
import java.util.Optional;

/**
 * A price that rises evenly: {@code base}, and each part once for everything that it counts.
 *
 * @param most it never gets higher; empty when the file names no limit
 */
public record Rise(int base, List<Part> by, Optional<Integer> most) {

    /** @param per what is counted, in the words of the rule or by its name: "Holy Oculum level". Empty where the sentence of the price says it */
    public record Part(int amount, Optional<String> per) {}
}
