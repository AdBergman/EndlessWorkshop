package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.EffectLine.Change;
import ewshop.core.EffectLine.How;
import ewshop.core.Piece;
import ewshop.core.Yield;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LineComparisonTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            +2 Songs on Dancers            | +2 Songs on Dancers
            +1 Loud Frog on Ponds          | A Frog jumps out when the Pond is built.
            Removes the limit of Dancers   | Any number of Dancers can come.
            """)
    void anEffectIsSaidByALineAboutTheSame(String effect, String line) {
        assertThat(LineComparison.isSaid(line(effect), false, List.of(line(line)))).isTrue();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            Removes the limit of Dancers on Bridges  | +1 Song on Bridges
            +1 Frog on Ponds                         | Adds an effect to Pond
            """)
    void theSamePlaceIsNotTheSame(String effect, String line) {
        assertThat(LineComparison.isSaid(line(effect), false, List.of(line(line)))).isFalse();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            -50% Moss cost on Beds    | Moss cost reduced by 50% | true
            +1 Moss to cost of water  | Water can be had for Moss | false
            -100% Moss on Beds        | They do not need Moss    | true
            """)
    void anAmountHasToBeThere(String effect, String line, boolean isSaid) {
        var amount = new EffectLine(line(effect).text(), false, Optional.empty(), false, false,
                Optional.of(new Change(How.GIVES, List.of(Yield.Kind.FOOD))));

        assertThat(LineComparison.isSaid(amount, false, List.of(line(line)))).isEqualTo(isSaid);
    }

    /** The game has no words for a rule, so a line with some of the same words can be about something else. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            Lamp limit at most 1   | Removes the limit of Dancers in the Lamp | false
            Lamp limit at most 1   | Only 1 Lamp                              | true
            Lamp limit ×0          | No Lamp at all                           | true
            """)
    void aRuleNeedsItsNumber(String rule, String line, boolean isSaid) {
        assertThat(LineComparison.isSaid(line(rule), true, List.of(line(line)))).isEqualTo(isSaid);
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), false, Optional.empty());
    }
}
