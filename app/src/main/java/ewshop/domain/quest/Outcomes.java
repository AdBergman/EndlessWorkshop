package ewshop.domain.quest;

import ewshop.domain.quest.Outcome.Sort;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.function.UnaryOperator;

/**
 * What an answer brings, good or bad.
 *
 * @param shown    what the game's window shows
 * @param notShown what happens as well, and the game does not show it
 * @param unsaid   happens too, but nothing can be said of it that the answer does not say already: a trait that only opens what another outcome
 *                 brings. Not for the page of the quest, only for the entry of that trait
 */
public record Outcomes(List<Outcome> shown, List<Outcome> notShown, List<Outcome> unsaid) {
    /** What the empire keeps. What it can spend, such as Dust, is none of these, and neither is what ends after some turns. */
    private static final Set<Sort> LASTING = EnumSet.of(Sort.TRAIT, Sort.EQUIPMENT, Sort.TECHNOLOGY, Sort.UNLOCK, Sort.COUNCIL_SEAT,
            Sort.PACIFICATION, Sort.ARMY, Sort.UNIT_JOINS, Sort.UNIT_ABILITY, Sort.HERO_JOINS, Sort.HERO_LEVEL, Sort.HERO_TRAIT, Sort.EXPERIENCE,
            Sort.NOTABLE_JOINS, Sort.POPULATION, Sort.SETTLEMENT);

    public Outcomes map(UnaryOperator<Outcome> change) {
        return new Outcomes(shown.stream().map(change).toList(), notShown.stream().map(change).toList(), unsaid.stream().map(change).toList());
    }

    public boolean giveSomethingThatStays() {
        return shown.stream().filter(one -> one.gain().orElse(true)).anyMatch(one -> LASTING.contains(one.sort()) || one.forGood());
    }

    /** Any loss, also an army that comes for a fight, and one that comes together with something good. */
    public boolean takeSomething() {
        return shown.stream().anyMatch(one -> one.mixed() || !one.gain().orElse(true));
    }
}
