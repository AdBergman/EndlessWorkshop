package ewshop.application.old;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class OldAddressTest {
    private final Map<String, OldAddress> all = OldAddress.all();

    @Test
    void theListHasEveryAddressOfTheOldSitemap() {
        assertThat(all).hasSize(2491).containsEntry("units/archer", new OldAddress("Unit_KinOfSheredyn_Archer"));
        assertThat(all.keySet()).allMatch(address -> address.matches("[a-z]+(/[a-z0-9]+(-[a-z0-9]+)*){1,2}"));
        assertThat(all.values()).allMatch(old -> old.key().matches("\\w+") && old.today().orElse("Key").matches("\\w+"));
    }

    @Test
    void whatOnlyAHandCouldFindHasTheKeyOfToday() {
        assertThat(all).containsEntry("districts/camp", new OldAddress("District_Camp_BeforeCamp", Optional.of("GameCamp")));
        assertThat(all.values().stream().filter(old -> old.today().isPresent())).hasSize(25);
    }
}
