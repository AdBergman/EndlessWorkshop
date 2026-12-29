package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.gamefile.ByHand.Said;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** {@link RealByHandTest} holds the list against the real file; here stands what is done with it. */
class ByHandTest {
    private static final Ref REJUVENATION = new Ref(Kind.FACTION_ACTION, "KinOfSheredyn_Military01", "Rejuvenation");

    @Test
    void anOldNameInATextBecomesTheTitleOfToday() {
        assertThat(ByHand.withTitles("Use Forced March and march.", Map.of(REJUVENATION.key(), REJUVENATION))).isEqualTo("Use Rejuvenation and march.");
        // Without the thing nobody knows its title.
        assertThat(ByHand.withTitles("Use Forced March and march.", Map.of())).isEqualTo("Use Forced March and march.");
    }

    @Test
    void theThingSaysWhatTheGameAlsoCallsIt() {
        assertThat(ByHand.inTheGame(REJUVENATION).alsoCalled()).contains("The game also calls it: Forced March.");
        assertThat(ByHand.inTheGame(new Ref(Kind.UNIT, "Unit_Spark", "Spark")).isTheSame()).isTrue();
    }

    @Test
    void anExplanationOutOfDateGivesWayOnlyWhileItSaysWhatIsNotTrue() {
        String old = "Holy Commandments are only available to the Kin.";

        assertThat(ByHand.sorted("GameHolyCommandment", old, null)).satisfies(said -> {
            assertThat(said.rule()).hasValueSatisfying(rule -> assertThat(rule).contains("the Order with"));
            assertThat(said.outOfDate()).contains(old);
        });
        assertThat(ByHand.sorted("GameHolyCommandment", "Corrected.", null))
                .isEqualTo(new Said(Optional.of("Corrected."), Optional.empty(), Optional.empty()));
    }

    @Test
    void aTaleThatTheExportDoesNotMarkIsNoRule() {
        assertThat(ByHand.sorted("Status_Unit_ReligiousRioter", "They were angry.", null))
                .isEqualTo(new Said(Optional.empty(), Optional.of("They were angry."), Optional.empty()));
        assertThat(ByHand.sorted("FactionTrait_Mukag_Units", "Long ago.\nEnables Tahuk Units.", null))
                .isEqualTo(new Said(Optional.of("Enables Tahuk Units."), Optional.of("Long ago."), Optional.empty()));
        assertThat(ByHand.sorted("FactionTrait_Mukag_Units", "Enables Tahuk Units.", null).rule()).contains("Enables Tahuk Units.");
    }
}
