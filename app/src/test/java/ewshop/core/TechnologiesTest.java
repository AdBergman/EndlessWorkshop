package ewshop.core;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Technologies.EraStart;
import java.util.List;
import org.junit.jupiter.api.Test;

class TechnologiesTest {
    private static final List<Integer> PRICES = List.of(12, 13, 17, 24, 36);
    private static final List<EraStart> ERAS = List.of(new EraStart(2, 2), new EraStart(3, 4));

    @Test
    void nobodyPaysLessThanThePriceWhenTheEraBegins() {
        assertThat(Technologies.lowestPrice(1, PRICES, ERAS)).contains(12);
        assertThat(Technologies.lowestPrice(2, PRICES, ERAS)).contains(17);
        assertThat(Technologies.lowestPrice(3, PRICES, ERAS)).contains(36);
    }

    @Test
    void whenItIsNotKnownWhenTheEraBeginsNoPriceIsMadeUp() {
        assertThat(Technologies.lowestPrice(4, PRICES, ERAS)).isEmpty();
    }
}
