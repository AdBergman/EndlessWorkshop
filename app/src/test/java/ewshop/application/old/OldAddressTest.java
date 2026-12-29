package ewshop.application.old;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.old.OldAddress.Lost;
import ewshop.application.old.OldAddress.Why;
import java.util.Map;
import java.util.Optional;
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
        assertThat(all.get("units/archer")).isEqualTo(new OldAddress("Unit_KinOfSheredyn_Archer"));
        assertThat(all.get("improvements/explorers-license").lost()).contains(new Lost("Explorer's License", Why.HIDDEN, Optional.empty()));
        assertThat(all.get("heroes/xenos").lost()).contains(new Lost("Xenos", Why.IN_A_QUEST, Optional.of("FactionQuest_Aspect_Chapter04_Step01")));
        assertThat(all.values().stream().flatMap(old -> old.lost().stream()).collect(groupingBy(Lost::why, counting())))
                .isEqualTo(Map.of(Why.HIDDEN, 22L, Why.IN_A_QUEST, 7L, Why.IN_FORTRESSES, 3L, Why.STILL_IN_THE_GAME, 1L));
    }

    @Test
    void whatTheGameNowOnlyExplainsHasTheKeyOfItsWord() {
        assertThat(all.get("districts/camp")).isEqualTo(new OldAddress("District_Camp_BeforeCamp", Optional.of("GameCamp"), Optional.empty()));
        assertThat(all.values().stream().filter(old -> old.today().isPresent())).hasSize(12);
    }
}
