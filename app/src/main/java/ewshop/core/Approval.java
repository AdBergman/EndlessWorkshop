package ewshop.core;

import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * What Approval is good for, and why it falls. Null and an empty list are not known: the file has the rule in a form that the site cannot read.
 *
 * @param start      every City has it before anything else counts
 * @param steps      the lowest one first
 * @param losses     Improvements, peoples and Councilors that take some, with the game's own lines about that
 * @param fromEvents some answers in events take it from a City or from all of them, for a time
 */
public record Approval(@Nullable Integer start, List<Step> steps, List<Vocation> vocations, CityCap cityCap, List<Loss> losses,
                       List<ForATime> fromEvents) {

    /**
     * @param from     the lowest Approval that belongs to it
     * @param to       it ends below this number; the last step goes up to it
     * @param inCity   what it changes in a City that has reached it; empty for no change
     * @param inEmpire what the average of all Cities changes for the empire
     */
    public record Step(String name, int from, int to, List<Share> inCity, List<Share> inEmpire) {}

    /** @param percent below 0 for a loss */
    public record Share(Yield.Kind of, int percent) {}

    /**
     * @param whenFull only who finds no room in the others is here
     * @param each     what everybody there gives, below 0 what they take
     */
    public record Vocation(String name, boolean whenFull, List<Amount> each) {}

    public record Amount(Yield.Kind of, int amount) {}

    /**
     * How many Cities an empire can have before Approval falls.
     *
     * @param first   what the first City above it takes from every City
     * @param further what each one after that takes
     */
    public record CityCap(@Nullable Integer start, @Nullable Integer first, @Nullable Integer further, List<CapChange> changes) {}

    /**
     * @param adds     below 0 for less. Without this and without {@code most} there is no City Cap any more
     * @param most     whatever else adds to it, it stays there
     * @param era      it comes with this Era
     * @param gauge    it comes with a step of this gauge of the factions
     * @param factions only for these; empty for everybody
     */
    public record CapChange(Optional<Integer> adds, Optional<Integer> most, Optional<Integer> era, Optional<Ref> deed, Optional<String> gauge,
                            List<Ref> factions) {}

    public record Loss(Ref by, List<EffectLine> lines) {}

    /** @param amounts what one event or another takes, the smallest first */
    public record ForATime(int turns, List<Integer> amounts) {}
}
