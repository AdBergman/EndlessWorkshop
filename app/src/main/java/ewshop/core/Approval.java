package ewshop.core;

import ewshop.core.Winning.Deed;
import java.util.List;
import java.util.Optional;
import lombok.With;
import org.jspecify.annotations.Nullable;

/**
 * What Approval is good for, and why it falls. Null and an empty list are not known: the file has the rule in a form that the site cannot read.
 *
 * @param start        every City has it before anything else counts
 * @param steps        the lowest one first
 * @param losses       Improvements, peoples, Councilors and statuses that take some, with the game's own lines about that. Of each kind the
 *                     greatest loss first
 * @param fromEvents   some answers in events take it from a City or from all of them, for a time
 * @param overthrow    what comes when the average of all Cities stays at the lowest step
 * @param fromFactions what raises it because of a trait
 * @param noneByWater  the factions for which a tile beside a River or a Lake gives none, nor any other yield
 */
public record Approval(@Nullable Integer start, List<Step> steps, List<Vocation> vocations, CityCap cityCap, @With List<Loss> losses,
                       List<ForATime> fromEvents, @Nullable Overthrow overthrow, List<OfFaction> fromFactions,
                       List<Ref> noneByWater) {

    Approval inPlainWords() {
        return withLosses(losses.stream().map(loss -> new Loss(loss.by, Formulas.asSentences(loss.lines))).toList());
    }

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
     * @param whenFull   only who finds no room in the others is here
     * @param each       what everybody there gives, below 0 what they take
     * @param exceptions the factions for which it is something else
     */
    public record Vocation(String name, boolean whenFull, List<Amount> each, List<ForFaction> exceptions) {}

    /** @param own what each of its own people gives there on top of that */
    public record ForFaction(Ref faction, List<Amount> each, Optional<OwnPeople> own) {}

    /** @param approval below 0 when they take some */
    public record OwnPeople(Ref people, int approval) {}

    public record Amount(Yield.Kind of, int amount) {}

    /**
     * How many Cities an empire can have before Approval falls.
     *
     * @param first   what the first City above it takes from every City
     * @param further what each one after that takes
     */
    public record CityCap(@Nullable Integer start, @Nullable Integer first, @Nullable Integer further, List<CapChange> changes) {}

    /**
     * @param adds        below 0 for less. Without this and without {@code most} there is no City Cap any more
     * @param most        whatever else adds to it, it stays there
     * @param era         it comes with this Era
     * @param gauge       it comes with this step of a gauge of the factions
     * @param territories so many more can belong to each City, from the same trait
     * @param factions    only for these; empty for everybody
     */
    public record CapChange(Optional<Integer> adds, Optional<Integer> most, Optional<Integer> era, Optional<Deed> deed, Optional<GaugeStep> gauge,
                            Optional<Integer> territories, List<Ref> factions) {}

    /** @param unit of what the gauge counts, such as Territories; empty when the file has no word for it */
    public record GaugeStep(String name, int at, Optional<String> unit) {}

    /** @param lines empty when how much it takes is not one number */
    public record Loss(Ref by, List<EffectLine> lines) {}

    /** @param amounts what one event or another takes, the smallest first */
    public record ForATime(int turns, List<Integer> amounts) {}

    /**
     * All in turns at Normal speed.
     *
     * @param after      so many at the lowest step
     * @param inCities   what every City loses in the time that it lasts
     * @param gives      Approval for every City when it is over, for some more turns
     */
    public record Overthrow(int after, int lasts, List<Share> inCities, int gives, int givesFor) {}

    /** @param lines those that raise it. What stands under a heading comes with it */
    public record OfFaction(Ref faction, Ref trait, List<EffectLine> lines) {}
}
