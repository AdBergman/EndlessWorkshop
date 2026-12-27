package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * A price: an amount, or a rule for one that depends on what the player has built.
 *
 * @param rule     the game's own words, such as "40 + 10 × Lamp Posts"
 * @param currency a resource, or a term such as Industry
 * @param fromEra  the price holds from this Era until the next one in the same currency; empty when it is the same in every Era
 */
public record Cost(Purpose purpose, Optional<Integer> amount, Optional<String> rule, Ref currency, Optional<Integer> fromEra) {

    public enum Purpose {
        /** The price of a first form. */
        RECRUIT,
        /** The price of evolving a unit into this one. */
        UPGRADE;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    public static Cost of(Purpose purpose, int amount, Ref currency) {
        return new Cost(purpose, Optional.of(amount), Optional.empty(), currency, Optional.empty());
    }

    /**
     * Leaves out the prices of Eras that have passed when the thing first comes, so that the first price is the one to pay then.
     *
     * @param prices of one currency, in the order of their Eras
     */
    public static List<Cost> from(int firstEra, List<Cost> prices) {
        long passed = prices.stream().filter(price -> price.fromEra().orElse(0) <= firstEra).count() - 1;
        return prices.stream().skip(Math.max(0, passed)).toList();
    }
}
