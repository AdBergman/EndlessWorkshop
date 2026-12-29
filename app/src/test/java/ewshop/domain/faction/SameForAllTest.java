package ewshop.domain.faction;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.MinorFaction.CouncilEffect;
import ewshop.domain.faction.MinorFaction.Elder;
import ewshop.domain.faction.MinorFaction.Joining;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class SameForAllTest {
    private static final Joining FREE = new Joining(List.of(), List.of(), List.of());
    private static final Joining NOT_FOR_ALL = new Joining(List.of(), List.of(), List.of(ref("Whispers")));

    @Test
    void whatAllOfThemSayStandsThere() {
        assertThat(SameForAll.of(List.of(faction("Marsh", FREE, "+3 Songs"), faction("Bog", FREE, "+3 Songs"))))
                .isEqualTo(new SameForAll(Optional.of(FREE), Optional.of(List.of(line("+3 Songs")))));
    }

    @Test
    void whatOneOfThemSaysInAnotherWayDoesNot() {
        SameForAll same = SameForAll.of(List.of(faction("Marsh", FREE, "+3 Songs"), faction("Bog", NOT_FOR_ALL, "+4 Songs")));

        assertThat(same.joining()).isEmpty();
        assertThat(same.asPartner()).isEmpty();
    }

    @Test
    void withoutMinorFactionsThereIsNothingToSay() {
        assertThat(SameForAll.of(List.of()).joining()).isEmpty();
    }

    private static MinorFaction faction(String name, Joining joining, String asPartner) {
        var elder = new Elder(ref("Elder of " + name), true, new CouncilEffect(ref("Seat"), List.of()),
                new CouncilEffect(ref("Partner of " + name), List.of(line(asPartner))));
        return MinorFaction.builder().ref(ref(name)).joining(joining).elder(elder).build();
    }

    private static Ref ref(String name) {
        return new Ref(Kind.TRAIT, name, name);
    }

    private static EffectLine line(String text) {
        var piece = new Piece(Optional.of(text), Optional.empty(), Optional.empty(), false, false);
        return new EffectLine(List.of(piece), false, Optional.empty());
    }
}
