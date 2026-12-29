package ewshop.domain;

import ewshop.domain.EffectLine.Change;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.With;

/**
 * An improvement, or what a District has in common with one.
 *
 * @param era          the first Era in which anybody can have it; empty when it does not come with an Era
 * @param eraByFaction the first Era of each faction, only when it is not the same for all
 * @param onlyFor      the factions of the game that can have it; an empty list means all of them
 * @param standsFor    the one that this faction cannot have, because it has this one in its place
 * @param limit        empty means as many as the player likes
 * @param saves        what has to be paid in these yields is less with it
 * @param sources      each way lets a City build it; none means that nothing has to be researched, found or won
 */
@Builder(toBuilder = true)
public record Building(Ref ref, Optional<Integer> era, List<FactionEra> eraByFaction, List<Ref> onlyFor, Optional<Ref> standsFor,
                       Optional<Limit> limit, List<Cost> costs, List<Yield> yields, List<Yield.Kind> saves, List<Line> effects,
                       List<Army> givesUnits, List<Source> sources, Optional<List<Piece>> lore) {

    /** A version of a faction with the name of the common one stands in the row of that one. */
    public boolean sharesTheRowOfTheCommonOne() {
        return standsFor.filter(common -> common.name().equals(ref.name())).isPresent();
    }

    public record FactionEra(Ref faction, int era) {}

    /**
     * @param under     it belongs under the line before it
     * @param districts those that the line names. A faction that can have none of them gets nothing from it
     * @param change    as in {@link EffectLine}
     * @param notFor    the factions that begin with a trait that takes this away. Empty when nobody does
     * @param atHigherLevels what a District says instead at its second level and above, where the file does not say how much more it gives there
     */
    @With
    public record Line(List<Piece> text, boolean under, List<Ref> districts, Optional<Change> change, Optional<List<Ref>> notFor,
                       Optional<List<Piece>> atHigherLevels) {}

    /** Units that come with it, once. */
    public record Army(Ref unit, int amount) {}

    public enum Limit {
        ONE_PER_CITY,
        ONE_PER_EMPIRE,
        /** A camp can have it too. */
        ONE_PER_SETTLEMENT,
        ONE_PER_TERRITORY,
        ONE_PER_WORLD;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
