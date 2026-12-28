package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Resource;
import ewshop.core.Resource.MarketPrice;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

class ResourceReaderTest {
    private final Path file = TestGameFile.create();

    @Test
    void aHalfStaysAHalf() {
        assertThat(priceOfHoneyAfter("{\"first\": 120, \"least\": 10, \"base\": 60, \"words\": \"It falls.\"}").atStock())
                .extracting(at -> at.price().toPlainString()).containsExactly("120", "65", "37.5");
    }

    @Test
    void whenTheFormulaDoesNotGiveTheFirstPriceTheSiteCannotTellTheOthers() {
        MarketPrice price = priceOfHoneyAfter("{\"first\": 51, \"least\": 10, \"base\": 25, \"words\": \"It falls.\"}");

        assertThat(price.first()).isEqualTo(51);
        assertThat(price.atStock()).isEmpty();
    }

    private MarketPrice priceOfHoneyAfter(String price) {
        JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + file))
                .sql("UPDATE derived_fields SET value = ? WHERE key = 'Resource_Honey' AND field = 'marketPrice'").param(price).update();
        return GameFile.read(file).cities().resources().stream().filter(one -> one.ref().key().equals("Resource_Honey"))
                .map(Resource::marketPrice).findFirst().orElseThrow();
    }
}
