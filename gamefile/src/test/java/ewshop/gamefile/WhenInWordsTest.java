package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

/** One line for each form. The sentences stand behind "only". */
class WhenInWordsTest {
    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '~', textBlock = """
            you have at least 2 Wicks                                  | with at least 2 Wicks
            you have at least 1500 Wicks on your City                  | with at least 1,500 Wicks on your City
            you have less than 1500 Wicks on your City                 | if your best City has less than 1,500 Wicks
            you have a boat                                            | with a boat
            you have less than 1 number of Oil Lamps                   | with no Oil Lamp
            you have at most 0 District with Workshop                  | with no Workshop
            you have at least 1 Bakeries                               | with at least 1 Bakery
            you have at most 2 District with Bakery                    | with at most 2 Bakeries
            you have at least 2 Unit with Lamplighter                  | with at least 2 Lamplighters
            you have at least 2 Population Unit with Owl Population    | with at least 2 Owl Population
            you do not have a Umbrella yet                             | without an Umbrella
            one of your Heroes has level 2 or more                     | with a Hero of level 2 or more
            you have at least 5 Wit in one of your Heroes              | with at least 5 Wit in one of your Heroes
            you have less than 9 Wit in one of your Heroes             | if your best Hero has less than 9 Wit
            you have at most 8 Wit in one of your Heroes               | if your best Hero has at most 8 Wit
            you have less than 4000 Oil in one of your Cities          | if your best City has less than 4,000 Oil
            you have less than 3 City level in 2 of your Cities        | if less than 2 of your Cities have at least 3 City level
            the faction of your empire has the affinity of the Owls    | with the affinity of the Owls
            your faction does not have the affinity of the Owls        | without the affinity of the Owls
            your empire has the Marsh Choir as a Protectorate          | with the Marsh Choir as a Protectorate
            your empire does not have the trait Sweet Talk             | without the trait Sweet Talk
            your empire does not play the Owl Court                    | if you do not play the Owl Court
            the Era of your empire is at least 3                       | from Era 3 on
            your empire is in Era 2 or later                           | from Era 2 on
            you chose “Whistle”                                        | after “Whistle”
            you chose “Whistle” in chapter 2, step 1                   | after “Whistle” in chapter 2, step 1
            you chose “Whistle” or you chose “Hum”                     | after “Whistle” or “Hum”
            something the file does not explain                        | if something holds that the file does not explain
            no Tidefall has come yet                                   | before the first Tidefall
            less than 3 Tidefalls have come                            | before the third Tidefall
            at least 1 Tidefall has come                               | after the first Tidefall
            exactly 1 Tidefall has come                                | between the first and the second Tidefall
            1 to 2 Tidefalls have come                                 | between the first and the third Tidefall
            you have explored at least 1% of the world                 | with at least 1% of the world explored
            you do not have at least 50 Wicks for 1 turn yet           | if you do not have at least 50 Wicks for 1 turn yet
            the territory has no Fortresses                            | if the territory has no Fortresses
            Candles is researched                                      | if Candles is researched
            """)
    void aSentenceHasTheWordsOfAPlayer(String inTheFile, String onThePage) {
        assertThat(WhenInWords.allOf(List.of(inTheFile))).contains(onThePage);
    }

    @ParameterizedTest
    @MethodSource
    void severalSentencesAreOnePhrase(String onThePage, List<String> inTheFile) {
        assertThat(WhenInWords.allOf(inTheFile)).contains(onThePage);
    }

    private static Stream<Arguments> severalSentencesAreOnePhrase() {
        return Stream.of(
                phrase("with 15 to 23 Battles Won", "you have at least 15 Battles Won", "you have less than 24 Battles Won"),
                phrase("with 1 to 4 Bakeries", "you have at most 4 District with Bakery", "you have at least 1 District with Bakery"),
                phrase("if your best Hero has 5 to 8 Wit, after “Hoot”",
                        "you have at least 5 Wit in one of your Heroes", "you have less than 9 Wit in one of your Heroes", "you chose “Hoot”"),
                phrase("if your best City has 2,000 to 3,999 Oil",
                        "you have at least 2000 Oil in one of your Cities", "you have less than 4000 Oil in one of your Cities"),
                phrase("if your best City has 15 to 49 Oil for 1 turn",
                        "you have at least 15 Oil on your City for 1 turn", "you do not have at least 50 Oil on your City for 1 turn yet"),
                phrase("with 5 to 8 Wicks for 1 turn", "you have at least 5 Wicks for 1 turn", "you do not have at least 9 Wicks for 1 turn yet"),
                phrase("with at least 5% and less than 10% of the world explored",
                        "you have explored at least 5% of the world", "you have explored less than 10% of the world"),
                phrase("if the level of the Hero is 7 to 10", "the level of the Hero is at least 7", "the level of the Hero is less than 11"),
                phrase("before the third Tidefall", "less than 4 Tidefalls have come", "less than 3 Tidefalls have come"),
                phrase("between the first and the third Tidefall", "at least 1 Tidefall has come", "less than 3 Tidefalls have come"),
                phrase("with at least 2 Wicks and a boat, after the first Tidefall",
                        "you have at least 2 Wicks", "at least 1 Tidefall has come", "you have a boat"),
                phrase("with a councilor with an Oil effect and a councilor with an Owl effect, in any seat",
                        "you have a councilor with an Oil effect, in any seat", "you have a councilor with an Owl effect, in any seat"),
                phrase("if Candles is not researched and not locked by a later Era",
                        "Candles is not researched", "Candles is not locked by a later Era"),
                phrase("with a boat, and something the file does not explain", "something the file does not explain", "you have a boat"),
                phrase("if the giver is not the Owls or the Marsh Choir", "the giver is not the Owls", "the giver is not the Marsh Choir"),
                phrase("if Candles is researched and the Owls are in the game", "Candles is researched", "the Owls are in the game"));
    }

    private static Arguments phrase(String onThePage, String... inTheFile) {
        return arguments(onThePage, List.of(inTheFile));
    }

    @Test
    void nothingIsAskedWithoutASentence() {
        assertThat(WhenInWords.allOf(List.of())).isEmpty();
    }

    @Test
    void whatOnlyDiffersInTheFactionIsSaidOnce() {
        assertThat(WhenInWords.anyOf(List.of("with a boat, with the affinity of the Owls", "with a boat, with the affinity of the Reeds",
                "with a boat, with the affinity of the Choir"))).containsExactly("with a boat, with the affinity of the Owls, Reeds or Choir");
        assertThat(WhenInWords.anyOf(List.of("with the affinity of the Owls", "from Era 2 on"))).hasSize(2);
    }
}
