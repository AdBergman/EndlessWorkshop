package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.faction.Rise;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class RiseReaderTest {
    private static final String RULE = "RpnDefinition/Rule_Hush.json";

    private final RiseReader rises = rises();

    private static RiseReader rises() {
        var export = new Export(JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + TestGameFile.create())), new BadRecords());
        var texts = new RichText(Token.read(export), Map.of());
        return new RiseReader(export, new Catalogue(export, texts), texts);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "12 + 2 × Moths                              | 12 | 2 Moths |",
            "100 × (1 + Moths), at most 1000             | 100 | 100 Moths | 1000",
            "50 × (songs of the Choir + 1) + 50          | 100 | 50 songs of the Choir |",
            "100 per Moths                               | 0  | 100 Moths |",
            "5 + 2 × Moths + 3 × songs of the Choir      | 5  | 2 Moths, 3 songs of the Choir |",
            "75 + cost of a Wick                         | 75 | 7 Wicks |",
            "150 + 50 × (Moths - 1)                      | 100 | 50 Moths |"})
    void aPriceThatRisesEvenlyHasItsParts(String rule, int base, String parts, Integer most) {
        Rise rise = rises.of(RULE, rule).orElseThrow();

        assertThat(rise.base()).isEqualTo(base);
        assertThat(rise.by().stream().map(part -> part.amount() + " " + part.per().orElseThrow())).containsExactly(parts.split(", "));
        assertThat(rise.most().orElse(null)).isEqualTo(most);
    }

    @Test
    void aFactorIsNotLostWithTheBrackets() {
        assertThat(rises.of(RULE, "(12 + 2 × Moths) × songs of the Choir"))
                .contains(new Rise(12, List.of(new Rise.Part(2, Optional.of("Moths"))), Optional.empty(), Optional.of("songs of the Choir")));
    }

    /** Half a price would be a wrong one. */
    @ParameterizedTest
    @ValueSource(strings = {"60", "12 + 2 × Bats", "2 × Moths × songs of the Choir", "12 + Moths", "(12 + 2 × Moths) × mood", "12 - 2 × Moths"})
    void aRuleOfAnotherFormHasNone(String rule) {
        assertThat(rises.of(RULE, rule)).isEmpty();
    }

    @Test
    void aRuleWithoutItsRecordHasNone() {
        assertThat(rises.of(null, "12 + 2 × Moths")).isEmpty();
    }
}
