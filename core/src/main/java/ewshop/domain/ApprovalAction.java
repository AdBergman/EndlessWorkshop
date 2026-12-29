package ewshop.domain;

import ewshop.domain.EffectLine.How;
import ewshop.domain.faction.FactionAction;
import ewshop.domain.faction.FactionAction.Unit;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.Rise;
import ewshop.domain.faction.Rise.Part;
import ewshop.domain.faction.Stance;
import ewshop.domain.faction.Stance.Aftermath;
import ewshop.domain.faction.Stance.Form;
import ewshop.domain.faction.Stance.Opening;
import ewshop.domain.faction.Stance.Place;
import ewshop.domain.faction.Stance.View;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * Something that the empires of one faction do when they want to, and that raises Approval.
 *
 * @param inOneCity it reaches the City that is chosen for it, and no other
 * @param turns     how long it lasts at the first level; empty when the action has no time of its own
 * @param stances   those in which it raises Approval, in the order of the story
 * @param gains     what it raises Approval by
 */
public record ApprovalAction(Ref faction, Ref action, boolean inOneCity, Optional<Integer> turns, List<InStance> stances, List<Gain> gains) {

    /**
     * @param quest that leads to the stance first
     * @param price at the first level; empty when the rule for it is of a form that the site cannot work out
     */
    public record InStance(String name, Ref quest, Optional<Price> price) {}

    /** @param rises it is higher later */
    public record Price(BigDecimal amount, boolean rises, Ref currency) {}

    /**
     * @param stances only in these; empty for every stance in which it can be done
     * @param later   only once a later chapter has changed the stance
     * @param turns   how long it stays when it is not over with the action
     */
    public record Gain(List<String> stances, boolean later, Optional<Integer> turns, EffectLine line) {}

    private record Found(String stance, boolean isFirst, Optional<Integer> turns, EffectLine line) {
        private boolean isTheSameAs(Found other) {
            return turns.equals(other.turns) && line.words().equals(other.line.words());
        }
    }

    public static Stream<ApprovalAction> of(MajorFaction faction) {
        return faction.actions().stream().flatMap(action -> of(faction, action).stream());
    }

    private static Optional<ApprovalAction> of(MajorFaction faction, FactionAction action) {
        List<Found> found = faction.stances().stream().flatMap(stance -> stance.forms().stream()
                .flatMap(form -> views(form, action).flatMap(view -> raising(stance, form, view)))).toList();
        if (found.isEmpty()) {
            return Optional.empty();
        }
        List<String> possible = faction.stances().stream()
                .filter(stance -> views(stance.forms().getFirst(), action).anyMatch(view -> !view.forbidden())).map(Stance::name).toList();
        return Optional.of(new ApprovalAction(faction.ref(), action.ref(),
                faction.stances().stream().flatMap(stance -> stance.forms().stream()).flatMap(form -> views(form, action))
                        .anyMatch(view -> view.where().equals(Optional.of(Place.SETTLEMENT))),
                action.numbers().stream().filter(number -> number.unit() == Unit.TURNS).map(number -> atFirst(number.amount())).findFirst(),
                faction.stances().stream().filter(stance -> found.stream().anyMatch(one -> one.stance.equals(stance.name())))
                        .map(stance -> inStance(stance, action)).toList(),
                gains(found, possible)));
    }

    private static Stream<View> views(Form form, FactionAction action) {
        return form.actions().stream().filter(view -> view.action().equals(action.ref()));
    }

    private static Stream<Found> raising(Stance stance, Form form, View view) {
        boolean isFirst = form == stance.forms().getFirst();
        return Stream.concat(raising(view.gives()).map(line -> new Found(stance.name(), isFirst, Optional.empty(), line)),
                view.then().stream().flatMap(then -> raising(then).map(line -> new Found(stance.name(), isFirst, then.turns(), line))));
    }

    private static Stream<EffectLine> raising(Aftermath then) {
        return raising(then.effects());
    }

    private static Stream<EffectLine> raising(List<EffectLine> lines) {
        return lines.stream().filter(line -> line.does(How.GIVES, Yield.Kind.APPROVAL));
    }

    /** Each line once, with all the stances that have it. */
    private static List<Gain> gains(List<Found> found, List<String> possible) {
        List<Found> each = new ArrayList<>();
        found.stream().filter(one -> each.stream().noneMatch(one::isTheSameAs)).forEach(each::add);
        return each.stream().map(one -> {
            List<Found> same = found.stream().filter(one::isTheSameAs).toList();
            List<String> stances = same.stream().map(Found::stance).distinct().toList();
            boolean isLater = same.stream().noneMatch(Found::isFirst);
            return new Gain(stances.containsAll(possible) && !isLater ? List.of() : stances, isLater, one.turns, one.line);
        }).toList();
    }

    private static InStance inStance(Stance stance, FactionAction action) {
        Form first = stance.forms().getFirst();
        BigDecimal times = views(first, action).findFirst().flatMap(View::priceTimes).orElse(BigDecimal.ONE);
        Optional<Price> price = Optional.of(action.costs()).filter(costs -> costs.size() == 1).map(List::getFirst)
                .flatMap(cost -> price(cost, times));
        return new InStance(stance.name(), first.openedBy().stream().map(Opening::quest).findFirst().orElseThrow(), price);
    }

    private static Optional<Price> price(FactionAction.Price cost, BigDecimal times) {
        return cost.rises().filter(rise -> rise.times().isEmpty()).map(rise -> BigDecimal.valueOf(atFirst(rise)))
                .or(() -> Optional.of(cost.amount()).filter(amount -> amount.matches("\\d+")).map(BigDecimal::new))
                .map(amount -> new Price(plain(amount.multiply(times)), cost.rises().isPresent(), cost.currency()));
    }

    /** With one of everything that it grows with: the lowest level is 1. */
    private static int atFirst(Rise rise) {
        return rise.base() + rise.by().stream().mapToInt(Part::amount).sum();
    }

    /** 50, and not 50.0 or 5E+1. */
    private static BigDecimal plain(BigDecimal amount) {
        BigDecimal plain = amount.stripTrailingZeros();
        return plain.scale() < 0 ? plain.setScale(0) : plain;
    }
}
