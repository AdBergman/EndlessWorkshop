package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class LinkedNamesTest {
    private static final Ref SLOWED = new Ref(Kind.STATUS, "Slowed_1", "Slowed I");
    private static final Ref SLOWED_MORE = new Ref(Kind.STATUS, "Slowed_2", "Slowed II");

    @Test
    void aNameInALineIsALinkAndTheRestStaysAsItIs() {
        var names = new LinkedNames(List.of(SLOWED, SLOWED_MORE));

        List<Piece> text = names.in(List.of(line("Applies Slowed II, never Slowed I or Slowed III"))).getFirst().text();

        assertThat(text).extracting(piece -> piece.text().orElseThrow()).containsExactly("Applies ", "Slowed II", ", never ", "Slowed I", " or Slowed III");
        assertThat(text).extracting(Piece::link).containsExactly(Optional.empty(), Optional.of(SLOWED_MORE), Optional.empty(), Optional.of(SLOWED),
                Optional.empty());
        assertThat(text).extracting(Piece::icon).containsExactly(Optional.of("Speed"), Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty());
    }

    @Test
    void aNameThatTwoOfThemHaveIsNoLink() {
        var names = new LinkedNames(List.of(SLOWED, new Ref(Kind.STATUS, "Slowed_On_The_Map", "Slowed I")));

        assertThat(names.in(List.of(line("Applies Slowed I"))).getFirst().text()).allMatch(piece -> piece.link().isEmpty());
    }

    @Test
    void aThingWithoutAStatusKeepsItsLine() {
        assertThat(new LinkedNames(List.of()).in(List.of(line("Slows down")))).containsExactly(line("Slows down"));
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.of("Speed"), Optional.empty(), false, false)), false, Optional.empty());
    }
}
