package ewshop.domain;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine.Change;
import ewshop.domain.EffectLine.How;
import ewshop.domain.faction.FactionAction;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.Rise;
import ewshop.domain.faction.Rise.Part;
import ewshop.domain.faction.Stance;
import ewshop.domain.faction.Stance.Aftermath;
import ewshop.domain.faction.Stance.Form;
import ewshop.domain.faction.Stance.Opening;
import ewshop.domain.faction.Stance.Place;
import ewshop.domain.faction.Stance.Reach;
import ewshop.domain.faction.Stance.View;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ApprovalActionTest {
    private static final Ref HUSH = new Ref(Kind.FACTION_ACTION, "Act_Hush", "Hush");
    private static final Ref REED = new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk");
    private static final Ref IDEAS = new Ref(Kind.TERM, "GameScience", "Ideas");

    /** Each line stands once, with the stances that have it, and with none of them when all have it. */
    @Test
    void anActionSaysWhatItGivesInWhichStance() {
        Rise price = new Rise(70, List.of(new Part(30, Optional.empty())), Optional.empty(), Optional.empty());
        ApprovalAction hush = ApprovalAction.of(faction(price, true)).findFirst().orElseThrow();

        assertThat(hush.inOneCity()).isTrue();
        assertThat(hush.turns()).contains(10);
        assertThat(hush.stances()).extracting(one -> one.name() + " with " + one.quest().name() + " " + one.price().orElseThrow().amount())
                .containsExactly("Quiet with Dusk 100", "Loud with Dawn 50");
        assertThat(hush.gains()).extracting(gain -> gain.stances() + " " + gain.later() + " " + gain.turns().orElse(0) + " " + gain.line().words())
                .containsExactly("[] false 0 +5 Approval", "[Loud] false 4 +1 Approval", "[Loud] true 0 +9 Approval");
    }

    @Test
    void aPriceByAnotherRuleIsNotKnownAndNotNothing() {
        assertThat(ApprovalAction.of(faction(new Rise(70, List.of(), Optional.empty(), Optional.of("bribe price factor")), true)))
                .singleElement().satisfies(hush -> assertThat(hush.stances()).allSatisfy(stance -> assertThat(stance.price()).isEmpty()));
    }

    @Test
    void anActionThatGivesNoApprovalIsNotOne() {
        assertThat(ApprovalAction.of(faction(new Rise(70, List.of(), Optional.empty(), Optional.empty()), false))).isEmpty();
    }

    private static MajorFaction faction(Rise price, boolean gives) {
        Rise turns = new Rise(5, List.of(new Part(5, Optional.empty())), Optional.empty(), Optional.empty());
        var action = new FactionAction(HUSH, List.of(), List.of(new FactionAction.Price("by a rule", IDEAS, Optional.of(price))), Optional.empty(),
                List.of(new FactionAction.Number(FactionAction.Unit.TURNS, Optional.empty(), turns)));
        List<EffectLine> five = gives ? List.of(approval("+5 Approval")) : List.of();
        List<Aftermath> after = gives ? List.of(new Aftermath(new Ref(Kind.STATUS, "Status_Glee", "Glee"), Reach.SETTLEMENTS, Optional.of(4),
                Optional.empty(), List.of(approval("+1 Approval")))) : List.of();
        List<EffectLine> nine = gives ? List.of(approval("+9 Approval")) : List.of();
        return MajorFaction.builder().ref(REED).actions(List.of(action)).stances(List.of(
                new Stance("Quiet", List.of(form("Dusk", Optional.empty(), five, List.of()))),
                new Stance("Loud", List.of(form("Dawn", Optional.of(new BigDecimal("0.5")), five, after),
                        form("Noon", Optional.of(new BigDecimal("0.5")), nine, after))))).build();
    }

    private static Form form(String quest, Optional<BigDecimal> times, List<EffectLine> gives, List<Aftermath> then) {
        return new Form(List.of(new Opening(new Ref(Kind.QUEST, quest, quest), Optional.empty(), false)), List.of(),
                List.of(new View(HUSH, "Applauded", false, times, Optional.of(Place.SETTLEMENT), gives, then, Optional.empty())));
    }

    private static EffectLine approval(String words) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), false, Optional.empty())
                .withChange(Optional.of(new Change(How.GIVES, List.of(Yield.Kind.APPROVAL))));
    }
}
