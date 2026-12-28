package ewshop.core.faction;

import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;

/**
 * Something that only the empires of a faction can do.
 *
 * @param cooldown turns until it can be used again, in digits or as a rule; empty when it needs none
 */
public record FactionAction(Ref ref, List<Piece> text, List<Price> costs, Optional<String> cooldown) {

    /**
     * @param amount a number, or the rule for it in words
     * @param rises  the same rule in numbers; empty for a price that stays the same, or whose rule is of another form
     */
    public record Price(String amount, Ref currency, Optional<Rise> rises) {}
}
