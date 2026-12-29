package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Source.Way;
import ewshop.domain.Technologies.EraStart;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class TechnologiesTest {
    private static final List<Integer> PRICES = List.of(12, 13, 17, 24, 36);
    private static final List<EraStart> ERAS = List.of(new EraStart(2, 2, List.of()), new EraStart(3, 4, List.of()));

    @Test
    void nobodyPaysLessThanThePriceWhenTheEraBegins() {
        assertThat(Technologies.lowestPrice(1, PRICES, 1, ERAS)).contains(13);
        assertThat(Technologies.lowestPrice(2, PRICES, 1, ERAS)).contains(17);
        assertThat(Technologies.lowestPrice(3, PRICES, 1, ERAS)).contains(36);
    }

    @Test
    void theTechnologiesOfTheFirstTurnAreThoseThatTheTraitsOfAFactionGive() {
        var ways = List.of(
                List.of(way(Way.TRAIT), way(Way.QUEST)),
                List.of(way(Way.TRAIT, "Lantern"), way(Way.TRAIT, "Reed", "Lantern")),
                List.of(way(Way.TRAIT, "Lantern")),
                List.of(way(Way.QUEST)),
                List.<Source>of());

        assertThat(Technologies.fromTheStart(ways, List.of("Lantern"))).isEqualTo(3);
        assertThat(Technologies.fromTheStart(ways, List.of("Lantern", "Reed"))).as("the fewest, so that no price is too high").isEqualTo(2);
        assertThat(Technologies.fromTheStart(ways.subList(3, 5), List.of("Lantern"))).isZero();
    }

    @Test
    void whenItIsNotKnownWhenTheEraBeginsNoPriceIsMadeUp() {
        assertThat(Technologies.lowestPrice(4, PRICES, 1, ERAS)).isEmpty();
    }

    private static Source way(Way way, String... onlyFor) {
        return new Source(way, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty(), false, false, Optional.empty(),
                Stream.of(onlyFor).map(faction -> new Ref(Kind.MAJOR_FACTION, faction, faction)).toList());
    }
}
