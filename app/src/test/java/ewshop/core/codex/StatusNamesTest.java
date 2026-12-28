package ewshop.core.codex;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class StatusNamesTest {
    private static final Ref SLOWED = new Ref(Kind.STATUS, "Slowed_1", "Slowed I");
    private static final Ref SLOWED_MORE = new Ref(Kind.STATUS, "Slowed_2", "Slowed II");

    @Test
    void aNameInALineIsALinkAndTheRestStaysAsItIs() {
        var names = new StatusNames(List.of(SLOWED, SLOWED_MORE));

        List<Piece> text = names.linkedIn(line("Applies Slowed II, never Slowed I or Slowed III")).text();

        assertThat(text).extracting(piece -> piece.text().orElseThrow()).containsExactly("Applies ", "Slowed II", ", never ", "Slowed I", " or Slowed III");
        assertThat(text).extracting(Piece::link).containsExactly(Optional.empty(), Optional.of(SLOWED_MORE), Optional.empty(), Optional.of(SLOWED),
                Optional.empty());
        assertThat(text).extracting(Piece::icon).containsExactly(Optional.of("Speed"), Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty());
    }

    @Test
    void aNameThatTwoOfThemHaveIsNoLink() {
        var names = new StatusNames(List.of(SLOWED, new Ref(Kind.STATUS, "Slowed_On_The_Map", "Slowed I")));

        assertThat(names.linkedIn(line("Applies Slowed I")).text()).allMatch(piece -> piece.link().isEmpty());
    }

    @Test
    void aThingWithoutAStatusKeepsItsLine() {
        assertThat(new StatusNames(List.of()).linkedIn(line("Slows down"))).isEqualTo(line("Slows down"));
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.of("Speed"), Optional.empty(), false, false)), false, Optional.empty());
    }
}
