package ewshop.domain.faction;

import java.util.List;
import java.util.Optional;

/**
 * An amount that changes evenly, such as a price: {@code base}, and each part once for everything that it counts.
 *
 * @param most  it never gets higher; empty when the file names no limit
 * @param times what the sum is multiplied by, in the words of the rule: "bribe price factor"
 */
public record Rise(int base, List<Part> by, Optional<Integer> most, Optional<String> times) {

    /**
     * @param amount below 0 where it gets less
     * @param per    what is counted, in the words of the rule or by its name: "Holy Oculum level". Empty where the sentence of the
     *               price says it
     * @param perEra it counts the Eras, and the first Era is one
     */
    public record Part(int amount, Optional<String> per, boolean perEra) {
        public Part(int amount, Optional<String> per) {
            this(amount, per, false);
        }
    }
}
