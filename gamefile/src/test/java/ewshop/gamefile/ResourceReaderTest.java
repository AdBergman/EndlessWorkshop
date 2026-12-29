package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Resource;
import ewshop.domain.Resource.MarketPrice;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;

class ResourceReaderTest {
    private final Path file = TestGameFile.create();

    @Test
    void aHalfStaysAHalf() {
        assertThat(priceOfHoneyAfter("{\"first\": 120, \"least\": 10, \"base\": 60, \"perBought\": 1, \"turns\": 10}").atStock())
                .extracting(at -> at.price().toPlainString()).containsExactly("120", "65", "37.5");
    }

    @Test
    void whenTheFormulaDoesNotGiveTheFirstPriceTheSiteCannotTellTheOthers() {
        MarketPrice price = priceOfHoneyAfter("{\"first\": 51, \"least\": 10, \"base\": 25, \"perBought\": 1, \"turns\": 10}");

        assertThat(price.first()).isEqualTo(51);
        assertThat(price.atStock()).isEmpty();
    }

    /** Not only a building, but no Lamp Post: "+10 Night Honey stock capacity" is only room for it. */
    @Test
    void everythingWithALineThatGivesItIsNamed() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, '+3 Speed', '+3 Night Honey on Attic') WHERE field = 'tooltipLines'");

        assertThat(honey().givenBy()).extracting(giver -> giver.ref().name()).containsExactly("Moth Hunter", "Soup Kitchen");
    }

    private MarketPrice priceOfHoneyAfter(String price) {
        TestGameFile.change(file, "UPDATE derived_fields SET value = ? WHERE key = 'Resource_Honey' AND field = 'marketPrice'", price);
        return honey().marketPrice();
    }

    private Resource honey() {
        return GameFile.read(file).cities().resources().stream().filter(one -> one.ref().key().equals("Resource_Honey")).findFirst().orElseThrow();
    }
}
