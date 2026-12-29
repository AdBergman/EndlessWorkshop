package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Winning.More;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class WinningTest {
    @Test
    void theShareGrowsFromTheFirstEraOnAndIsRounded() {
        assertThat(More.of(new BigDecimal("0.02"), new BigDecimal("1.5"), 16).eras()).extracting(More.InEra::percent).containsExactly(3, 7, 23);
    }
}
