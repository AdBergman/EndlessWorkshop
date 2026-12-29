package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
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
        assertThat(LineComparison.isSaid(line(effect), List.of(line(line)))).isTrue();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            Removes the limit of Dancers on Bridges  | +1 Song on Bridges
            +1 Frog on Ponds                         | Adds an effect to Pond
            """)
    void theSamePlaceIsNotTheSame(String effect, String line) {
        assertThat(LineComparison.isSaid(line(effect), List.of(line(line)))).isFalse();
    }

    /** A line with some of the same words can be about something else. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            -50% Moss cost on Beds    | Moss cost reduced by 50%                 | true
            +1 Moss to cost of water  | Water can be had for Moss                | false
            Lamp limit at most 1      | Removes the limit of Dancers in the Lamp | false
            Lamp limit at most 1      | Only 1 Lamp                              | true
            Lamp limit at most 1      | They can only have one Lamp              | true
            Lamp limit at most 1      | Makes a Lamp out of a Dancer             | false
            """)
    void anAmountHasToBeThere(String effect, String line, boolean isSaid) {
        assertThat(LineComparison.isSaid(line(effect), List.of(line(line)))).isEqualTo(isSaid);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            -100% Moss on Beds        | They do not need Moss
            Lamp limit ×0             | No Lamp at all
            +1000 Lamps               | Removes the limit of Lamps
            """)
    void noneAtAllAndNoLimitNeedNoNumber(String effect, String line) {
        assertThat(LineComparison.isSaid(line(effect), List.of(line(line)))).isTrue();
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), false, Optional.empty());
    }
}
