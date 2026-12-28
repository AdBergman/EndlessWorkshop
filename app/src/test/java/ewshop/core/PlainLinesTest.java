package ewshop.core;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.codex.Relation.Reach;
import ewshop.core.codex.Status;
import ewshop.core.codex.Status.End;
import ewshop.core.codex.Status.On;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class PlainLinesTest {

    @Test
    void whoeverHitsAUnitGetsWhatABadStatusGivesForTheDamage() {
        // A space that never breaks stands where the game has an icon.
        Thing soaked = soaked(line("Recovers \u00a0Oil equal to 25% of the \u00a0Damage dealt"), line("When this Unit is attacked:"),
                line("Gains 5 Oil for 10% of the Damage dealt").withUnder(true), line("Recovers 5 Oil"));

        assertThat(PlainLines.of(soaked, Optional.of(status(false))).effects()).extracting(EffectLine::words).containsExactly(
                "Whoever hits this Unit recovers \u00a0Oil equal to 25% of the \u00a0Damage dealt", "When this Unit is attacked:",
                "The attacker gains 5 Oil for 10% of the Damage dealt", "Recovers 5 Oil");
        assertThat(PlainLines.of(soaked, Optional.of(status(true)))).isEqualTo(soaked);
        assertThat(PlainLines.of(soaked, Optional.empty())).isEqualTo(soaked);
    }

    @Test
    void anEndThatTheRulesDoNotHaveIsOnlyPromised() {
        Thing soaked = soaked(line("Loses 2 Oil"), line("When Battle Round ends:"), line("Removes Soaked").withUnder(true));

        Thing plain = PlainLines.of(soaked, Optional.of(status(false, "at the start of the round")));
        assertThat(plain.effects()).extracting(EffectLine::words).containsExactly("Loses 2 Oil");
        assertThat(plain.never()).allMatch(EffectLine::noSuchEffect);
        assertThat(plain.never()).extracting(EffectLine::words).containsExactly("When Battle Round ends:", "Removes Soaked");
        assertThat(PlainLines.of(soaked, Optional.of(status(false, "at the end of the round", "after the hit")))).isEqualTo(soaked);
        assertThat(PlainLines.of(soaked, Optional.of(status(false)))).as("no rule is known").isEqualTo(soaked);
    }

    private static Status status(boolean good, String... ends) {
        List<End> rules = Stream.of(ends).map(when -> new End(when, List.of(), Reach.ITSELF)).toList();
        return new Status(On.UNIT, true, good, Optional.empty(), false, Optional.of(rules).filter(all -> !all.isEmpty()), false, false,
                Optional.empty(), Optional.empty());
    }

    private static Thing soaked(EffectLine... lines) {
        return new Thing(new Ref(Kind.STATUS, "Status_Soaked", "Soaked"), true, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(),
                List.of(lines), List.of());
    }

    private static EffectLine line(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), false, Optional.empty());
    }
}
