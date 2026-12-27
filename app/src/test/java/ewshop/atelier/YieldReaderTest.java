package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Yield;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class YieldReaderTest {
    private final Map<String, Token> tokens = Token.read(new Export(
            JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + TestGameFile.create())), new BadRecords()));

    @Test
    void readsTheNumberAndTheCondition() {
        assertThat(yields("+3 [DustColored] Copper")).containsExactly(new Yield(Yield.Kind.DUST, Optional.of(3), Optional.empty()));
        assertThat(yields("+3 [DustColored] Copper  per  Moth")).containsExactly(new Yield(Yield.Kind.DUST, Optional.of(3), Optional.of("per Moth")));
    }

    @Test
    void oneNumberCanStandForSeveralYields() {
        assertThat(yields("+20 [FoodColored] [DustColored] per Moth")).extracting(Yield::of).containsExactly(Yield.Kind.FOOD, Yield.Kind.DUST);
    }

    @Test
    void aShareIsAYieldWithoutANumber() {
        assertThat(yields("+20% [FoodColored] Soup")).containsExactly(new Yield(Yield.Kind.FOOD, Optional.empty(), Optional.empty()));
    }

    @Test
    void whatIsTakenAwayIsNoYield() {
        assertThat(yields("-1 [DustColored] Copper per Moth")).isEmpty();
    }

    @Test
    void aLineAboutSomethingElseIsNoYield() {
        assertThat(yields("+20 [FoodColored] Soup cost")).isEmpty();
        assertThat(yields("+3 Moths")).isEmpty();
        assertThat(yields("Copper roads are built")).isEmpty();
    }

    private List<Yield> yields(String text) {
        var line = new EffectLine(new RichText(tokens, Map.of()).read(text).orElseThrow(), false);
        return new YieldReader(tokens).in(List.of(line));
    }
}
