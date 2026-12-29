package ewshop.application.old;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class OldFactionsTest {
    private final OldFactions factions = new OldFactions(List.of(
            faction("Lantern", "Lantern Guild"), faction("Faction_Mukag", "Tahuks"), faction("Faction_KinOfSheredyn", "Kin of Sheredyn"),
            faction("Faction_LastLord", "Last Lords"), faction("Faction_SilentMiller", "Loud Bakers"), faction("Minor_ThePond", "Ponds")));

    @ParameterizedTest
    @CsvSource({
            "Faction_LastLord, Faction_LastLord", "LORDS, Faction_LastLord", "lastlord, Faction_LastLord", "faction_lastlord, Faction_LastLord",
            "sheredyn, Faction_KinOfSheredyn", "mukag, Faction_Mukag", "lantern, Lantern"})
    void aFactionIsUnderstoodInEveryWordThatTheSiteAccepted(String word, String key) {
        assertThat(factions.find(word)).map(Ref::key).contains(key);
    }

    @ParameterizedTest
    @CsvSource({"Silent Miller, Faction_SilentMiller", "loud-bakers, Faction_SilentMiller", "The Pond, Minor_ThePond", "tahuk, Faction_Mukag"})
    void aFactionIsFoundByItsOldNameAndByThatOfToday(String name, String key) {
        assertThat(factions.find(name)).map(Ref::key).contains(key);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "faction", "bakers"})
    void anUnknownFactionIsNone(String word) {
        assertThat(factions.find(word)).isEmpty();
    }

    private static Ref faction(String key, String name) {
        return new Ref(Kind.MAJOR_FACTION, key, name);
    }
}
