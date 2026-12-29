package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import ewshop.domain.Cost;
import ewshop.domain.Cost.Purpose;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.testing.TestGameFile;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class CostReaderTest {
    private final JdbcClient database = JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + TestGameFile.create()));
    private final CostReader costs = costs();

    private CostReader costs() {
        var export = new Export(database, new BadRecords());
        var catalogue = new Catalogue(export, new RichText(Token.read(export), Map.of()));
        return new CostReader(export, catalogue, new GrowthReader(export, catalogue));
    }

    @Test
    void aPriceThatGrowsKeepsItsRule() {
        assertThat(costs.of("DistrictDefinition/District_Post.json", Purpose.BUILD, 0))
                .allSatisfy(price -> assertThat(price.amount()).isEmpty())
                .extracting(price -> price.rule().orElseThrow() + " " + price.currency().name())
                .containsExactly("40 + 10 × Lamp Posts + 3 × Districts built + change to the District cost, at most 900 Labour", "5 × Moths Copper");
    }

    @Test
    void aPriceInWordsThatIsOnlyANumberIsAnAmount() {
        assertThat(costs.of("ImprovementDefinition/Improvement_Soup.json", Purpose.BUILD, 0))
                .containsExactly(Cost.of(Purpose.BUILD, 80, new Ref(Kind.TERM, "GameIndustry", "Labour")));
    }

    @Test
    void aFirstFormWithThePriceOfAnEvolutionShowsItWithADoubt() {
        String heron = "UnitDefinition_Reed/Unit_Heron.json";
        database.sql("INSERT INTO derived_fields (path, field, value) VALUES (?, 'instantCosts', ?)").params(heron, """
                [{"field": "MoneyInstantCostDefinition", "constant": -1, "rule": "Price_Upgrade_Copper", "words": "600 Copper"}]""").update();

        assertThat(costs().of(heron, Purpose.RECRUIT, 4)).extracting(cost -> cost.amount().orElseThrow() + " " + cost.currency().name(), Cost::notConfirmed)
                .containsExactly(tuple("240 Labour", false), tuple("600 Copper", true));
        assertThat(costs().of(heron, Purpose.UPGRADE, 4)).noneMatch(Cost::notConfirmed);
    }
}
