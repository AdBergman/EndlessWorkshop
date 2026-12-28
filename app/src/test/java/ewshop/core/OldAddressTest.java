package ewshop.core;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.OldAddress.Lost;
import java.util.Map;
import org.junit.jupiter.api.Test;

class OldAddressTest {
    private final Map<String, OldAddress> all = OldAddress.all();

    @Test
    void theListHasEveryAddressOfTheOldSitemap() {
        assertThat(all).hasSize(2491);
        assertThat(all.keySet()).allMatch(address -> address.matches("[a-z]+(/[a-z0-9]+(-[a-z0-9]+)*){1,2}"));
        assertThat(all.values()).allMatch(old -> old.key().matches("\\w+"));
    }

    @Test
    void whatIsLostHasItsNameOnlyIfTheGameHadOne() {
        assertThat(all.get("units/archer").lost()).isEmpty();
        assertThat(all.get("improvements/explorers-license").lost()).contains(new Lost("Explorer's License", false));
        assertThat(all.get("heroes/xenos").lost()).contains(new Lost("Xenos", true));
        assertThat(all.values().stream().filter(old -> old.lost().isPresent())).hasSize(45);
    }
}
