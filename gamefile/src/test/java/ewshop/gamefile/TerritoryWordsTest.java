package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.gamefile.Conditions.Condition;
import java.util.List;
import org.junit.jupiter.api.Test;

class TerritoryWordsTest {
    private static final Condition RIVER = territory("has a river");
    private static final Condition COAST = territory("is coastal");

    @Test
    void theSameInAnotherOrderIsSaidOnce() {
        assertThat(TerritoryWords.of("Go to the marked Territory", List.of(List.of(RIVER, COAST), List.of(COAST, RIVER))))
                .contains("with a river, coastal");
    }

    @Test
    void whoAsksForMoreThanAnotherSaysNothing() {
        assertThat(TerritoryWords.of("Go to the marked Territory", List.of(List.of(COAST, RIVER), List.of(RIVER))))
                .contains("with a river");
    }

    private static Condition territory(String isLike) {
        return new Condition("territory", "the territory the quest picks " + isLike, false, List.of(), null, null, null);
    }
}
