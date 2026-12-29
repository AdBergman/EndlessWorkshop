package ewshop.domain.faction;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.MinorFaction.Joining;
import java.util.List;
import org.junit.jupiter.api.Test;

class SameForAllTest {
    private static final Joining FREE = new Joining(List.of(), List.of(), List.of());
    private static final Joining NOT_FOR_ALL = new Joining(List.of(), List.of(), List.of(new Ref(Kind.TRAIT, "Whispers", "Whispers")));

    @Test
    void whatAllOfThemSayStandsThere() {
        assertThat(SameForAll.of(List.of(faction(FREE), faction(FREE))).joining()).contains(FREE);
    }

    @Test
    void whatOneOfThemSaysInAnotherWayDoesNot() {
        assertThat(SameForAll.of(List.of(faction(FREE), faction(NOT_FOR_ALL))).joining()).isEmpty();
    }

    @Test
    void withoutMinorFactionsThereIsNothingToSay() {
        assertThat(SameForAll.of(List.of()).joining()).isEmpty();
    }

    private static MinorFaction faction(Joining joining) {
        return MinorFaction.builder().joining(joining).build();
    }
}
