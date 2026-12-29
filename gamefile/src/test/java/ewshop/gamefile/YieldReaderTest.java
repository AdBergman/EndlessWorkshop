package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.Change;
import ewshop.domain.EffectLine.How;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class YieldReaderTest {
    private final Map<String, Token> tokens = Token.read(new Export(
            JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + TestGameFile.create())), new BadRecords()));
    private final YieldReader reader = new YieldReader(tokens, Map.of("GameDistrictLevel", new Ref(Kind.TERM, "GameDistrictLevel", "Level")));

    @Test
    void readsTheNumberAndTheCondition() {
        assertThat(yields("+3 [DustColored] Copper")).containsExactly(new Yield(Yield.Kind.DUST, Optional.of(3), Optional.empty(), false, List.of()));
        assertThat(yields("+3 [DustColored] Copper  per  Moth")).containsExactly(new Yield(Yield.Kind.DUST, Optional.of(3), Optional.of("per Moth"), false, List.of()));
    }

    @Test
    void oneNumberCanStandForSeveralYields() {
        assertThat(yields("+20 [FoodColored] [DustColored] per Moth")).extracting(Yield::of).containsExactly(Yield.Kind.FOOD, Yield.Kind.DUST);
        assertThat(yields("+20% [FoodColored]Soup [DustColored]Copper production on Moths")).extracting(Yield::of)
                .containsExactly(Yield.Kind.FOOD, Yield.Kind.DUST);
    }

    @Test
    void aShareIsAYieldWithoutANumber() {
        assertThat(yields("+20% [FoodColored] Soup")).containsExactly(new Yield(Yield.Kind.FOOD, Optional.empty(), Optional.empty(), false, List.of()));
    }

    @Test
    void whatIsTakenAwayIsNoYieldButAChange() {
        assertThat(yields("-1 [DustColored] Copper per Moth")).isEmpty();
        assertThat(reader.changesIn(line("-1 [DustColored] Copper per Moth"), List.of())).extracting(Yield::amount).containsExactly(Optional.of(-1));
    }

    @Test
    void aLineAboutSomethingElseIsNoYield() {
        assertThat(yields("+3 Moths")).isEmpty();
        assertThat(yields("Copper roads are built")).isEmpty();
    }

    @Test
    void whatComesForEachLevelOfTheDistrictSaysSo() {
        assertThat(yields("+4 [DustColored] Copper per Level")).extracting(Yield::perLevel).containsExactly(true);
        assertThat(yields("+4 [DustColored] Copper per Level on Lamp Posts")).extracting(Yield::perLevel).containsExactly(false);
    }

    @ParameterizedTest
    @ValueSource(strings = {"+2 [DustColored] Copper", "+15% [DustColored] Copper in this City", "+(2 × level) [DustColored] Copper", "+1 [DustColored] on [FoodColored] Barns",
            "+50% [DustColored] Copper when a Moth is caught", "+100 [DustColored] Copper reward from Raze"})
    void whatAddsGives(String line) {
        assertThat(reader.change(line(line).text())).contains(new Change(How.GIVES, List.of(Yield.Kind.DUST)));
    }

    @ParameterizedTest
    @ValueSource(strings = {"-25% [DustColored] Copper cost on Lamp Posts", "-15 [DustColored] Copper cost on Lamp Posts", "-25% [DustColored] Copper consumption",
            "-5 [DustColored] Copper Upkeep on Unit", "-30% [DustColored] Copper to buyout on City", "-25% [DustColored] Copper on Lamp Post cost",
            "-50% [DustColored] Copper Penalty from Moths"})
    void lessToPayIsASaving(String line) {
        assertThat(reader.change(line(line).text())).contains(new Change(How.SAVES, List.of(Yield.Kind.DUST)));
        assertThat(yields(line)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"-1 [DustColored] Copper per Moth", "-25% [DustColored] Copper on Lamp Posts", "+25% [DustColored] Copper cost", "+5 [DustColored] Copper Upkeep",
            "+50% [DustColored] Copper Penalty from Moths"})
    void aLossAndAHigherPriceTake(String line) {
        assertThat(reader.change(line(line).text())).contains(new Change(How.TAKES, List.of(Yield.Kind.DUST)));
        assertThat(yields(line)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"+3 Moths", "-25% Moths cost", "-25%", "+1 Moth on [FoodColored] Barns", "+300 Moths on [FoodColored]",
            "+25% [DustColored] Copper stolen on Moths", "Fixed [DustColored] Copper at 60", "[DustColored] Copper roads are built"})
    void anyOtherLineIsAboutSomethingElse(String line) {
        assertThat(reader.change(line(line).text())).isEmpty();
    }

    private List<Yield> yields(String text) {
        return reader.in(line(text), List.of());
    }

    private EffectLine line(String text) {
        return new EffectLine(new RichText(tokens, Map.of()).read(text).orElseThrow(), false, Optional.empty());
    }
}
