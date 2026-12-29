package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import java.util.List;

/**
 * One step of a gauge or of a population.
 *
 * @param at         what has to be reached: a number, or the game's rule for it, such as "5 - reduction of the first threshold". On the page of a
 *                   faction it is the number for this faction
 * @param exceptions the factions that have to reach something else. Empty on the page of a faction
 * @param opens      what the empire may build or do from here on
 */
public record Step(int number, String at, List<AtFor> exceptions, List<Ref> opens, List<EffectLine> effects) {
    public record AtFor(String at, List<Ref> factions) {}
}
