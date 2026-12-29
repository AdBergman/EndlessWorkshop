package ewshop.domain.quest;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * How much of something. One of the three is there.
 *
 * @param value   the same for everybody. What is taken away has a minus
 * @param percent the value is a share: 50 is one half
 * @param by      what it depends on, with all its values
 * @param rule    in words, where it has no table
 */
public record Amount(Optional<BigDecimal> value, boolean percent, Optional<Table> by, Optional<String> rule) {

    /** @param lastHolds the last value stays for everything after it */
    public record Table(Count count, int from, List<Integer> values, boolean lastHolds) {}

    public enum Count {
        ERA,
        /** Those that have come so far. */
        TIDEFALLS;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }

    /** The same, taken away. */
    public Amount less() {
        return new Amount(value.map(BigDecimal::negate), percent, by, rule);
    }

    public boolean takesAway() {
        return value.map(BigDecimal::signum).orElseGet(() -> by.map(table -> table.values.getFirst()).orElse(1)) < 0;
    }
}
