package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CostTest {
    private static final Ref LABOUR = new Ref(Kind.TERM, "Labour", "Labour");

    @ParameterizedTest(name = "first in Era {0}: from {1}")
    @CsvSource({"0, 1 3 4", "1, 1 3 4", "2, 1 3 4", "3, 3 4", "5, 4"})
    void theFirstPriceIsTheOneToPayWhenTheThingFirstComes(int firstEra, String left) {
        List<Cost> prices = Cost.from(firstEra, List.of(price(1), price(3), price(4)));

        assertThat(prices).extracting(price -> price.fromEra().orElseThrow()).isEqualTo(Arrays.stream(left.split(" ")).map(Integer::valueOf).toList());
    }

    @Test
    void aPriceForEveryEraStays() {
        var always = Cost.of(Cost.Purpose.UPGRADE, 5, LABOUR);

        assertThat(Cost.from(4, List.of(always))).containsExactly(always);
    }

    private static Cost price(int fromEra) {
        return new Cost(Cost.Purpose.RECRUIT, Optional.of(100 * fromEra), Optional.empty(), LABOUR, Optional.of(fromEra), Optional.empty(), false);
    }
}
