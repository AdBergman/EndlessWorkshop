package ewshop.core;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class EffectLineTest {

    @Test
    void aLineIsRepeatedOnlyUnderAnotherHeading() {
        assertThat(withoutRepeats("+1 Song", "+1 Song", "At home:", "+2 Lamps", "+2 Lamps", "At sea:", "+2 Lamps"))
                .containsExactly("+1 Song", "At home:", "+2 Lamps", "At sea:", "+2 Lamps");
    }

    @Test
    void aHeadingThatComesAgainStandsOnceWithAllItsLines() {
        assertThat(withoutRepeats("At home:", "+2 Lamps", "At sea:", "+3 Fish", "At home:", "+1 Cat"))
                .containsExactly("At home:", "+2 Lamps", "+1 Cat", "At sea:", "+3 Fish");
    }

    @Test
    void whatFollowsAHeadingBelongsUnderItUntilTheNextOne() {
        List<EffectLine> lines = Stream.of("+1 Song", "Adds an effect to Lamp:", "+2 Oil", "Adds an effect to Net:", "+3 Fish", "At sea:")
                .map(EffectLineTest::line).toList();

        assertThat(EffectLine.underTheirHeadings(lines)).extracting(line -> (line.under() ? "- " : "") + words(line))
                .containsExactly("+1 Song", "Adds an effect to Lamp:", "- +2 Oil", "Adds an effect to Net:", "- +3 Fish");
    }

    private static String words(EffectLine line) {
        return EffectLine.words(line.text());
    }

    /** The Holy Oculum makes the Laboratory cheaper by one record, and another one that does nothing has the same words. */
    @Test
    void theSameWordsAreTheSameLineAlsoWhenOneOfThemIsBold() {
        var plain = new EffectLine(List.of(piece("-10% on Lamps", false)), false, Optional.empty());
        var bold = new EffectLine(List.of(piece("-10% on ", false), piece("Lamps", true)), false, Optional.empty());

        assertThat(EffectLine.withoutRepeats(List.of(bold, plain))).containsExactly(bold);
        assertThat(EffectLine.withoutRepeats(List.of(bold, plain.hiddenByTheGame()))).hasSize(2);
    }

    private static Piece piece(String text, boolean bold) {
        return new Piece(Optional.of(text), Optional.empty(), Optional.empty(), bold, false);
    }

    private static List<String> withoutRepeats(String... lines) {
        List<EffectLine> all = Stream.of(lines).map(EffectLineTest::line).toList();
        return EffectLine.withoutRepeats(all).stream().map(line -> line.text().getFirst().text().orElseThrow()).toList();
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), false, Optional.empty());
    }
}
