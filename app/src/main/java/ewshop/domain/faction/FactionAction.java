package ewshop.domain.faction;

import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Something that only the empires of a faction can do.
 *
 * @param cooldown turns until it can be used again, in digits or as a rule; empty when it needs none
 * @param numbers  how much it does, how far, how long and how likely. The text of the game leaves these out
 */
public record FactionAction(Ref ref, List<Piece> text, List<Price> costs, Optional<String> cooldown, List<Number> numbers) {

    /**
     * @param amount a number, or the rule for it in words
     * @param rises  the same rule in numbers; empty for a price that stays the same, or whose rule is of another form
     */
    public record Price(String amount, Ref currency, Optional<Rise> rises) {}

    /**
     * @param name   what it is a number of, in the words of the game. Empty where the unit says it, as with Damage
     * @param amount the number, and what each part adds to it. For something that never changes there are no parts
     */
    public record Number(Unit unit, Optional<String> name, Rise amount) {}

    public enum Unit {
        DAMAGE,
        RANGE,
        TURNS,
        /** 80 is 80%. */
        PERCENT;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
