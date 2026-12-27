package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Cost;
import ewshop.core.Cost.Purpose;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.testing.TestGameFile;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class CostReaderTest {
    private final Export export = new Export(
            JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + TestGameFile.create())), new BadRecords());
    private final CostReader costs = new CostReader(export, new Catalogue(export, new RichText(Token.read(export), Map.of())));

    @Test
    void aPriceThatGrowsKeepsItsRule() {
        assertThat(costs.of("DistrictDefinition/District_Post.json", Purpose.RECRUIT, 0))
                .allSatisfy(price -> assertThat(price.amount()).isEmpty())
                .extracting(price -> price.rule().orElseThrow() + " " + price.currency().name())
                .containsExactly("40 + 10 × Lamp Posts Labour", "5 × Moths Copper");
    }

    @Test
    void aPriceInWordsThatIsOnlyANumberIsAnAmount() {
        assertThat(costs.of("ImprovementDefinition/Improvement_Soup.json", Purpose.RECRUIT, 0))
                .containsExactly(Cost.of(Purpose.RECRUIT, 80, new Ref(Kind.TERM, "GameIndustry", "Labour")));
    }
}
