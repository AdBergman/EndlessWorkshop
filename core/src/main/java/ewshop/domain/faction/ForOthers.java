package ewshop.domain.faction;

import java.util.Comparator;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * Another technology or building of the same name, for other factions.
 *
 * @param factions how many have it
 * @param same     it does the same, so that at most the Era is different
 */
public record ForOthers(int factions, Optional<Integer> era, boolean same) {

    static Optional<ForOthers> mostCommonOf(Stream<ForOthers> ofTheSameName) {
        return ofTheSameName.max(Comparator.comparing(ForOthers::factions));
    }
}
