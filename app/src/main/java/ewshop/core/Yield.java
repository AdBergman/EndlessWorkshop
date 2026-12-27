package ewshop.core;

import java.util.Optional;

/**
 * One line that says what a building gives, as a number, so that a page can filter and sort. What it takes away is only in the effects.
 *
 * @param amount empty when the line gives a share or a formula
 * @param when   what it depends on, in the words of the line, such as "for each adjacent River". Empty when the building always gives it
 */
public record Yield(Kind of, Optional<Integer> amount, Optional<String> when) {

    public enum Kind {
        APPROVAL,
        DUST,
        FOOD,
        FORTIFICATION,
        INDUSTRY,
        INFLUENCE,
        SCIENCE;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
