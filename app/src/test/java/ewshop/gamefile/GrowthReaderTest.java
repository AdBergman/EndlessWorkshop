package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Cost.Growth;
import ewshop.domain.Cost.Growth.Part;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class GrowthReaderTest {
    private static final String LAMP_POST = "DistrictDefinition/District_Post.json";
    private static final String REED_TORCH = "DistrictDefinition/District_Torch.json";
    private static final Part PER_POST = new Part(10, "Lamp Post", true);

    private final Export export = new Export(
            JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + TestGameFile.create())), new BadRecords());
    private final GrowthReader growth = new GrowthReader(export, new Catalogue(export, new RichText(Token.read(export), Map.of())));

    @Test
    void eachPartSaysWhetherTheDistrictItselfCounts() {
        String rule = "40 + 10 × Lamp Posts + 3 × Districts built";

        assertThat(read(LAMP_POST, rule)).contains(new Growth(40, List.of(PER_POST, new Part(3, "District", true))));
        assertThat(read(REED_TORCH, rule)).contains(new Growth(40, List.of(PER_POST, new Part(3, "District", false))));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "40 + 10 × Lamp Posts", "40 + 10 × Lamp Posts + change to the District cost", "40 + 10 × Lamp Posts, at most 900",
            "40 + 10 × Lamp Posts less the change to the District cost, at most (900 less the change to the District cost)"
    })
    void whatAnEffectChangesAndTheHighestPriceStayInTheRule(String rule) {
        assertThat(read(LAMP_POST, rule)).contains(new Growth(40, List.of(PER_POST)));
    }

    @Test
    void theFirstOneCanCostAsMuchAsEachPartAdds() {
        assertThat(read(LAMP_POST, "10 × (Lamp Posts + 1), at most 900")).contains(new Growth(10, List.of(PER_POST)));
        assertThat(read(LAMP_POST, "5000 + change to the District cost")).contains(new Growth(5000, List.of()));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "40 + 10 × Lamp Posts ^ 2", "40 + 10 × Lamp Posts × Weather", "40 + 10 × Lamp Posts + 2 × Clouds", "40 + 10 × Lamp Posts + Moths",
            "10 × Lamp Posts", "(40 + 10 × (Lamp Posts - 1)) × 2", "10 × (Lamp Posts + 1) + 3 × Districts built", "40 + 10 × Lamp Posts, at least 60"
    })
    void aRuleThatIsNotUnderstoodCompletelyHasNoParts(String rule) {
        assertThat(read(LAMP_POST, rule)).isEmpty();
    }

    @Test
    void aRuleWithoutItsFormulaHasNoParts() {
        assertThat(growth.of(LAMP_POST, null, "40 + 10 × Lamp Posts")).isEmpty();
    }

    private Optional<Growth> read(String path, String rule) {
        return growth.of(path, "RpnDefinition/Price_Post.json", rule);
    }
}
