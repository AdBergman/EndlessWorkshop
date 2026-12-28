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

    private static List<String> withoutRepeats(String... lines) {
        List<EffectLine> all = Stream.of(lines).map(EffectLineTest::line).toList();
        return EffectLine.withoutRepeats(all).stream().map(line -> line.text().getFirst().text().orElseThrow()).toList();
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), false, Optional.empty());
    }
}
