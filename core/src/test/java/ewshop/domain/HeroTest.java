package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Source.Way;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class HeroTest {
    @ParameterizedTest(name = "a hero of a {0} that comes by {1}: {2}")
    @CsvSource({"MAJOR_FACTION, DRAW, true", "MAJOR_FACTION, MARKET, false", "MINOR_FACTION, DRAW, false", ", DRAW, false"})
    void onlyAHeroOfAMajorFactionIsDrawnWithItsPopulation(Kind faction, Way way, boolean expected) {
        var source = new Source(way, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty(), false, false, Optional.empty(), List.of());

        assertThat(Hero.isDrawnWithPopulation(Optional.ofNullable(faction).map(kind -> new Ref(kind, "Key", "Name")), List.of(source)))
                .isEqualTo(expected);
    }
}
