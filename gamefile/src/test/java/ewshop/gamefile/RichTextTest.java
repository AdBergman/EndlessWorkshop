package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class RichTextTest {
    private static final Ref LAMP = new Ref(Kind.TERM, "Lamp", "Lamp");

    private final RichText texts = new RichText(Map.of(
            "Flame", new Token("Flame", "word", "Flame", Set.of("flame", "flames")),
            "Coin", new Token("Coin", "word", "Copper Coin", Set.of("copper", "coin", "coins")),
            "Arrow", new Token("Arrow", "nothing", null, Set.of()),
            "Hum", new Token("Hum", "asWritten", null, Set.of()),
            "<i>Click</i>", new Token("<i>Click</i>", "asWritten", null, Set.of()),
            "TBD", new Token("TBD", "internal", null, Set.of())), Map.of("Lamp", LAMP));

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            +2 [Flame] Flames            | +2 Flames
            +2 [Flame] of the big Flame  | +2 of the big Flame
            +2 [Flame] of the very big Flame | +2 Flame of the very big Flame
            +2 [Flame] on Lamps. Flames  | +2 Flame on Lamps. Flames
            +2 [Flame] <b>Flames</b>     | +2 Flames
            pay in Coins [Coin]          | pay in Coins
            +2 [Coin] per Turn           | +2 Copper Coin per Turn
            [Arrow] Go on                | Go on
            Go [Arrow] on                | Go on
            [Hum] it says                | [Hum] it says
            +20[Coin][Flame]on Lamps     | +20 Copper Coin Flame on Lamps
            +20% [Coin], [Flame]!        | +20% Copper Coin, Flame!
            the [Flame]Flames            | the Flames
            on [Flame] Oil Lamps Districts   | on Oil Lamps Districts
            on [Flame] <a=Lamp>Lamp</a> District | on Lamp District
            pay [Coin] District Upkeep   | pay Copper Coin District Upkeep
            on [Flame] Districts         | on Flame Districts
            [Flame] in all Districts     | Flame in all Districts
            <a=Lamp>Lamp</a><a=Nothing>Oil</a> Cost | Lamp Oil Cost
            two <a=Lamp>Lamp</a>s, <b>un</b>lit  | two Lamps, unlit
            under a <b>oil</b> Lamp      | under an oil Lamp
            A one-time Lamp, a Lamp      | A one-time Lamp, a Lamp
            """)
    void anIconGetsItsWordUnlessTheTextSaysIt(String written, String read) {
        assertThat(texts.plain(written)).contains(read);
    }

    @Test
    void linksAndWeightBecomePieces() {
        assertThat(texts.read("A <b>bright <a=Lamp>lamp</a></b>, <a=Nothing>gone</a> <c=FF0000>red</c>")).contains(List.of(
                piece("A ", Optional.empty(), false),
                piece("bright ", Optional.empty(), true),
                piece("lamp", Optional.of(LAMP), true),
                piece(", gone red", Optional.empty(), false)));
    }

    @Test
    void anIconStandsBeforeTheTextThatFollowsIt() {
        assertThat(texts.read("+2 [Flame] Flames")).contains(List.of(
                piece("+2 ", Optional.empty(), false),
                new Piece(Optional.of(" Flames"), Optional.of("Flame"), Optional.empty(), false, false)));
    }

    @Test
    void tagsBetweenBracketsThatBelongToTheTextAreRead() {
        assertThat(texts.read("[<i>Click</i>]").orElseThrow()).extracting(piece -> piece.text().orElseThrow(), Piece::italic)
                .containsExactly(tuple("[", false), tuple("Click", true),
                        tuple("]", false));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", " ", "[Arrow]", "[TBD] later", "Win {0} times", "A [Token] nobody explained"})
    void whatIsNotReadyForPlayersStaysAway(String written) {
        assertThat(texts.read(written)).isEmpty();
    }

    private static Piece piece(String text, Optional<Ref> link, boolean bold) {
        return new Piece(Optional.of(text), Optional.empty(), link, bold, false);
    }
}
