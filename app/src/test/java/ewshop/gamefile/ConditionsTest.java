package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.gamefile.Conditions.Condition;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ConditionsTest {
    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '~', textBlock = """
            "Have at most 2 District with Mine in Empire" is done already | you have at most 2 District with Mine
            "Do not have a Seer in Empire" is done already                | you do not have a Seer
            "Have at least 9 Might in one of your Heroes" is not done yet | you have less than 9 Might in one of your Heroes
            "Have 24 Battles Won" is not done yet                         | you have less than 24 Battles Won
            "Have 15 Battles Won" is done already                         | you have at least 15 Battles Won
            "Have at least 50 Wicks for 1 turn" is not done yet           | you do not have at least 50 Wicks for 1 turn yet
            "Have at least 4 Number of open Books" is not done yet        | you have less than 4 open Books
            "Reach 3 Owls" is done already                                | "Reach 3 Owls" is done already
            you have a chair                                              | you have a chair
            """)
    void whatATaskCountsIsWhatThePlayerHas(String inTheFile, String onThePage) {
        assertThat(condition(inTheFile, false).inPlainWords()).isEqualTo(onThePage);
    }

    @Test
    void whatEverybodyIsWithoutIsNoCondition() {
        Condition always = condition("your empire does not have the trait Moonlight, which nothing in the game gives", true);
        Condition never = condition("your empire has the trait Moonlight, which nothing in the game gives", false);

        assertThat(Conditions.of(new Conditions("", null, List.of(always, never)))).containsExactly(never);
    }

    private static Condition condition(String plain, boolean absent) {
        return new Condition("any", plain, absent, List.of(), null, null, null);
    }
}
