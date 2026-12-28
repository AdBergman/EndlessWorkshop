package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class FormulasTest {

    @Test
    void whatHasTheSameFormulaStandsInOneSentence() {
        List<EffectLine> lines = List.of(share("Soup", "-"), share("Copper", "-"), line("+1 Song"), share("Oil", "+"));

        assertThat(Formulas.asSentences(lines)).extracting(GameWords::plain).containsExactly(
                "Less Soup and Copper, the more of the Fields are muddy: with half of them muddy, 25% less", "+1 Song",
                "More Oil, the more of the Fields are muddy: with half of them muddy, 25% more");
        assertThat(Formulas.in(lines)).containsExactly("×(1 − muddy Field ÷ (the larger of 1 and 2 × Field))",
                "×(1 + muddy Field ÷ (the larger of 1 and 2 × Field))");
    }

    @Test
    void aLossThatSomethingCanLessenSaysHowMuchItIsAtMost() {
        List<EffectLine> lines = List.of(line("-(5 - what lessens this loss) ", "Songs", " per Owl"));

        assertThat(Formulas.asSentences(lines)).extracting(GameWords::plain)
                .containsExactly("Takes up to 5 Songs per Owl, and less where something lessens this loss");
        assertThat(Formulas.in(lines)).containsExactly("−(5 − what lessens this loss) Songs per Owl");
    }

    @Test
    void everyOtherLineStaysAsItIs() {
        List<EffectLine> lines = List.of(line("+(1 × Owl) Songs"), line("−3 Oil"));

        assertThat(Formulas.asSentences(lines)).isEqualTo(lines);
        assertThat(Formulas.in(lines)).isEmpty();
    }

    /** As the file has it: an icon before the name, and a space that never breaks. */
    private static EffectLine share(String name, String how) {
        var icon = new Piece(Optional.of("\u00a0"), Optional.of(name), Optional.empty(), false, false);
        return new EffectLine(Stream.concat(Stream.of(icon), line(name, " ×(1 " + how + " muddy Field ÷ (the larger of 1 and 2 × Field))").text().stream()).toList(),
                false, Optional.empty());
    }

    private static EffectLine line(String... words) {
        return new EffectLine(Stream.of(words).map(one -> new Piece(Optional.of(one), Optional.empty(), Optional.empty(), false, false)).toList(),
                false, Optional.empty());
    }
}
