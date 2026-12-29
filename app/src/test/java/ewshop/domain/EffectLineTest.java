package ewshop.domain;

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

    /** As joinAlike of the frontend: neighbors with the same amount of something else. */
    @Test
    void whatDiffersOnlyInItsNameIsPrintedAsOneLine() {
        List<EffectLine> lines = List.of(amount("+2", " Food on Mine"), amount("+2", " Movement Points on Mine"), amount("+3", " Dust on Mine"),
                amount("+3", " Dust on Farm"), line("+2 Food on Mine"), line("+2 Dust on Mine"), amount("Best", " Food"), amount("Best", " Dust"));

        assertThat(EffectLine.asPrinted(lines)).extracting(List::size).containsExactly(2, 1, 1, 1, 1, 1, 1);
        assertThat(EffectLine.asPrinted(List.of(lines.get(0), lines.get(1).withUnder(true)))).hasSize(2);
    }

    private static EffectLine amount(String amount, String of) {
        return line(amount).withText(List.of(piece(amount, false), piece(of, false).withIcon(Optional.of("Picture"))));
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
