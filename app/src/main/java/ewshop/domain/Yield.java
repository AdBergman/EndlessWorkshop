package ewshop.domain;

import java.util.List;
import java.util.Optional;

/**
 * One line that says what a building gives, as a number, so that a page can filter and sort. What it takes away is only in the effects.
 *
 * @param amount empty when the line gives a share or a formula
 * @param when   what it depends on, in the words of the line, such as "for each adjacent River". Empty when the building always gives it
 * @param perLevel  it gives the amount for each level that it has itself
 * @param districts the Districts that the line names. A faction that can have none of them gets nothing from it
 */
public record Yield(Kind of, Optional<Integer> amount, Optional<String> when, boolean perLevel, List<Ref> districts) {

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
