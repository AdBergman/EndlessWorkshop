package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.atelier.Conditions.Condition;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Two tasks that never are possible at once must not look as if the game drew one of them. */
class OppositesTest {
    /** "!" is a condition that must not hold. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '~', textBlock = """
            you have less than 2 Works                     | you have at least 2 Works                 | true
            you have less than 3 Works                     | you have at least 2 Works                 | false
            you have less than 2 Works                     | you have at least 2 Forums                | false
            no Tidefall has come yet                       | at least 1 Tidefall has come              | true
            at least 2 Tidefalls have come                 | exactly 1 Tidefall has come               | true
            the Approval adds up to less than 60           | the Approval adds up to at least 60       | true
            !Feudalism is not researched                   | Feudalism is researched                   | true
            !Feudalism is not researched                   | Markets is researched                     | false
            !"Have at least 3 Wicks" is not done yet       | "Have at least 3 Wicks" is done already   | true
            !"Have at least 5 Wicks" is not done yet       | "Have at least 3 Wicks" is done already   | false
            """)
    void whatNeverHoldsAtOnce(String one, String other, boolean are) {
        assertThat(Opposites.are(condition(one), condition(other))).isEqualTo(are);
        assertThat(Opposites.are(condition(other), condition(one))).isEqualTo(are);
    }

    @Test
    void theLowerLimitSaysAllThatTheHigherOneSays() {
        Condition three = condition("less than 3 Tidefalls have come");
        Condition four = condition("less than 4 Tidefalls have come");

        assertThat(Opposites.saysMore(three, four)).isTrue();
        assertThat(Opposites.saysMore(four, three)).isFalse();
        assertThat(Opposites.saysMore(three, three)).isFalse();
    }

    private static Condition condition(String words) {
        return new Condition("any", words.replaceFirst("^!", ""), words.startsWith("!"), List.of(), null, null, null);
    }
}
