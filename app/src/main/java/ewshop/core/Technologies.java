package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * @param priceLists the Science for the next technology, by the number of technologies a player already has. At normal speed, without
 *                   discounts. Many technologies share one list
 * @param eras       every Era but the first, in which the game begins
 */
public record Technologies(List<Technology> technologies, List<List<Integer>> priceLists, List<EraStart> eras) {

    /** @param technologies how many a player must have researched for this Era to begin */
    public record EraStart(int era, int technologies) {}

    /**
     * The least Science that a player pays for a technology of this Era. Its price rises with every technology the player has, and an Era
     * begins only after a number of them. So from Era 2 on, nobody ever pays the first prices of a list.
     *
     * @return empty when it is not known when the Era begins
     */
    public static Optional<Integer> lowestPrice(int era, List<Integer> prices, List<EraStart> eras) {
        if (era == 1) {
            return Optional.of(prices.getFirst());
        }
        return eras.stream().filter(start -> start.era() == era).findFirst().map(start -> prices.get(start.technologies()));
    }
}
