package ewshop.core;

import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * An improvement, or what a District has in common with one.
 *
 * @param era          the first Era in which anybody can have it; empty when it does not come with an Era
 * @param eraByFaction the first Era of each faction, only when it is not the same for all
 * @param onlyFor      the factions of the game that can have it; an empty list means all of them
 * @param standsFor    the one that this faction cannot have, because it has this one in its place
 * @param limit        empty means as many as the player likes
 * @param sources      each way lets a City build it; none means that nothing has to be researched, found or won
 */
@Builder(toBuilder = true)
public record Building(Ref ref, Optional<Integer> era, List<FactionEra> eraByFaction, List<Ref> onlyFor, Optional<Ref> standsFor,
                       Optional<Limit> limit, List<Cost> costs, List<Yield> yields, List<EffectLine> effects, List<Army> givesUnits,
                       List<Source> sources, Optional<List<Piece>> lore) {

    public record FactionEra(Ref faction, int era) {}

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
