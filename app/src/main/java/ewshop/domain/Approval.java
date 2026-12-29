package ewshop.domain;

import static java.util.stream.Collectors.toSet;

import ewshop.domain.Winning.Deed;
import ewshop.domain.faction.Step.AtFor;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import lombok.With;
import org.jspecify.annotations.Nullable;

/**
 * What Approval is good for, what raises it and why it falls. Null and an empty list are not known: the file has the rule in a form that the
 * site cannot read.
 *
 * @param start         every City has it before anything else counts
 * @param steps         the lowest one first
 * @param technologies  what raises it as soon as it is researched
 * @param gains         Councilors, Anomalies, peoples, minor factions as a Protectorate, statuses and traits of Heroes that raise it, with the
 *                      game's own lines about that. Of each kind the greatest first. What a City builds stands with the Cities
 * @param losses        Improvements, peoples, Councilors and statuses that take some, in the same way
 * @param givenByEvents some answers in events give it to a City or to all of them, for a time
 * @param takenByEvents and some take it
 * @param overthrow     what comes when the average of all Cities stays at the lowest step
 * @param fromFactions  what raises it because of a trait
 * @param fromActions   what raises it because an empire does something
 * @param noneByWater   the factions for which a tile beside a River or a Lake gives none, nor any other yield
 * @param ofTheirTile   Districts that give a share of what their own tile gives, and so only where the tile gives some
 */
public record Approval(@Nullable Integer start, List<Step> steps, List<Vocation> vocations, CityCap cityCap, List<ByTechnology> technologies,
                       @With List<Cause> gains, @With List<Cause> losses, List<ForATime> givenByEvents, List<ForATime> takenByEvents,
                       @Nullable Overthrow overthrow, List<OfFaction> fromFactions, List<ApprovalAction> fromActions,
                       List<Ref> noneByWater, List<Ref> ofTheirTile) {

    Approval inPlainWords() {
        return withLosses(losses.stream().map(loss -> loss.withLines(Formulas.asSentences(loss.lines))).toList());
    }

    /** What nobody can have is left out, and with it a status that raises it and that nothing gives. What an action leaves stands with it. */
    Approval forWhom(WhoCanHave who) {
        return withGains(gains.stream().filter(gain -> gain.by.kind() != Kind.STATUS || who.isGiven(gain.by) && !isOfAnAction(gain, who))
                .flatMap(gain -> gain.forWhom(who)).toList())
                .withLosses(allStepsAlike(losses.stream().flatMap(loss -> loss.forWhom(who)).toList()));
    }

    private boolean isOfAnAction(Cause gain, WhoCanHave who) {
        Set<String> said = fromActions.stream().flatMap(action -> action.gains().stream()).map(one -> one.line().words()).collect(toSet());
        return who.isGivenOnlyBy(Kind.FACTION_ACTION, gain.by) && gain.lines.stream().map(EffectLine::words).allMatch(said::contains);
    }

    /** The steps of a status have one name. Where everybody can have one of them, it could be wrong to hide the others from some. */
    private static List<Cause> allStepsAlike(List<Cause> causes) {
        Set<String> forEverybody = causes.stream().filter(cause -> cause.by.kind() == Kind.STATUS && cause.onlyFor.isEmpty())
                .map(cause -> cause.by.name()).collect(toSet());
        return causes.stream().map(cause ->
                cause.by.kind() == Kind.STATUS && forEverybody.contains(cause.by.name()) ? cause.withOnlyFor(List.of()) : cause).toList();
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

    /** @param onlyFor as in {@link Technology} */
    public record ByTechnology(Ref by, Optional<Integer> era, Optional<Integer> lowestPrice, List<EffectLine> lines, List<Ref> onlyFor) {}

    /**
     * @param needs   so many of the people an empire must have; empty for what each of them does, and for everything else
     * @param lines   empty when how much it takes is not one number
     * @param onlyFor the factions that can have it and get something from it; an empty list means all of them
     */
    public record Cause(Ref by, Optional<Needs> needs, @With List<EffectLine> lines, @With List<Ref> onlyFor) {

        private Stream<Cause> forWhom(WhoCanHave who) {
            return who.onlyFor(by, onlyFor).map(this::withOnlyFor).stream();
        }
    }

    /** @param exceptions the factions that need another number */
    public record Needs(String at, List<AtFor> exceptions) {}

    /** @param amounts what one event or another gives, or below 0 what it takes, the smallest first */
    public record ForATime(int turns, List<Integer> amounts) {}

    /**
     * All in turns at Normal speed.
     *
     * @param after      so many at the lowest step
     * @param inCities   what every City loses in the time that it lasts
     * @param gives      Approval for every City when it is over, for some more turns
     */
    public record Overthrow(int after, int lasts, List<Share> inCities, int gives, int givesFor) {}

    /**
     * @param quest what gives the trait; empty where the faction begins with it
     * @param lines those that raise it. What stands under a heading comes with it
     * @param first what has to be built before it raises anything; empty where nothing has to
     */
    public record OfFaction(Ref faction, Ref trait, Optional<Ref> quest, List<EffectLine> lines, Optional<BuiltFirst> first) {}

    /**
     * @param stages one after the other: the second one is made of the first
     * @param opener the technology without which the last of them cannot be built; empty when it is not known
     * @param era    of that technology
     */
    public record BuiltFirst(List<Stage> stages, Optional<Ref> opener, Optional<Integer> era) {}

    /** @param turns that it takes; empty when not known */
    public record Stage(Ref thing, ApprovalAction.Price price, Optional<Integer> turns) {}
}
