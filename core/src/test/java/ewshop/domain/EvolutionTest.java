package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;
import org.junit.jupiter.api.Test;

class EvolutionTest {
    @Test
    void theTierCountsTheStepsBackToTheFirstForm() {
        var evolution = new Evolution(Map.of("Beacon", "Spark", "Lighthouse", "Beacon"));

        assertThat(evolution.tier("Spark")).isZero();
        assertThat(evolution.tier("Beacon")).isEqualTo(1);
        assertThat(evolution.tier("Lighthouse")).isEqualTo(2);
    }

    @Test
    void aCircleIsAMistakeInTheFileAndDoesNotRunForever() {
        var circle = new Evolution(Map.of("Spark", "Beacon", "Beacon", "Spark"));

        assertThatThrownBy(() -> circle.tier("Spark")).hasMessageContaining("circle");
    }
}
