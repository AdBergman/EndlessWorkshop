package ewshop.domain;

import java.util.List;
import java.util.Optional;

/**
 * A price: an amount, or a rule for one that depends on what the player has built.
 *
 * @param rule     the game's own words, such as "40 + 10 × Lamp Posts"
 * @param currency a resource, or a term such as Industry
 * @param fromEra  the price holds from this Era until the next one in the same currency; empty when it is the same in every Era
 * @param grows    the parts of a price that grows; empty for one that does not, or whose rule is of another form
 * @param notConfirmed the game's data has this price, but it looks like a leftover, and nobody has seen it in the game
 */
public record Cost(Purpose purpose, Optional<Integer> amount, Optional<String> rule, Ref currency, Optional<Integer> fromEra,
                   Optional<Growth> grows, boolean notConfirmed) {

    public enum Purpose {
        /** The price of a District, an improvement or an extractor. */
        BUILD,
        /** The price of a first form. */
        RECRUIT,
        /** The price of evolving a unit into this one. */
        UPGRADE;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * The price of the next one: {@code from}, and each part once for every District it counts. Only the Districts of the same City count.
     * What an effect changes and the highest price are not here; the words of the rule have them.
     */
    public record Growth(int from, List<Part> by) {

        /**
         * @param per    what is counted, such as "District" or "Food District"
         * @param itself the District with this price counts too, so that the second one costs this much more
         */
        public record Part(int amount, String per, boolean itself) {}
    }

    public static Cost of(Purpose purpose, int amount, Ref currency) {
        return new Cost(purpose, Optional.of(amount), Optional.empty(), currency, Optional.empty(), Optional.empty(), false);
    }

    public Cost butNotConfirmed() {
        return new Cost(purpose, amount, rule, currency, fromEra, grows, true);
    }

    /** The payment alone, to compare it with one that holds from another Era. */
    public Cost withoutEra() {
        return new Cost(purpose, amount, rule, currency, Optional.empty(), grows, notConfirmed);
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
