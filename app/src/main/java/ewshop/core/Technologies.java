package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * @param priceLists the Science for the next technology, by the number of technologies a player already has. At normal speed, without
 *                   discounts. Many technologies share one list
 * @param eras       every Era but the first, in which the game begins
 */
public record Technologies(List<Technology> technologies, List<List<Integer>> priceLists, List<EraStart> eras) {

    /**
     * @param technologies how many a player must have for this Era to begin, with those from the start
     * @param brings       what begins with it, by name
     */
    public record EraStart(int era, int technologies, List<EraEffect> brings) {}

    /**
     * Something that begins with an Era.
     *
     * @param thing   a unit or a building that may be built from now on, or an effect of the Era
     * @param onlyFor the factions of the game that get it; an empty list means all of them
     * @param effects what an effect of the Era does; empty for a unit or a building, whose own page says it
     */
    public record EraEffect(Ref thing, List<Ref> onlyFor, List<EffectLine> effects) {}

    /**
     * How many technologies a player has on the first turn. The traits of a faction give them, and they count for the price of the next one.
     *
     * @param ways     for each technology, the ways to get it beside research
     * @param factions the keys of the factions a player can choose
     * @return the fewest that one of them begins with; 0 when nothing says so
     */
    public static int fromTheStart(List<List<Source>> ways, List<String> factions) {
        return factions.stream()
                .mapToInt(faction -> (int) ways.stream().filter(some -> some.stream().anyMatch(way -> isFromTheStart(way, faction))).count())
                .min().orElse(0);
    }

    private static boolean isFromTheStart(Source way, String faction) {
        boolean works = way.onlyFor().isEmpty() || way.onlyFor().stream().anyMatch(one -> one.key().equals(faction));
        return way.way() == Source.Way.TRAIT && way.opens().isEmpty() && works;
    }

    /**
     * The least Science that a player pays for a technology of this Era. Its price rises with every technology the player has. Some are there
     * from the start, and a later Era begins only after a number of them. So nobody ever pays the first prices of a list.
     *
     * @param fromTheStart how many technologies a player has on the first turn
     * @return empty when it is not known when the Era begins
     */
    public static Optional<Integer> lowestPrice(int era, List<Integer> prices, int fromTheStart, List<EraStart> eras) {
        if (era == 1) {
            return Optional.of(prices.get(fromTheStart));
        }
        return eras.stream().filter(start -> start.era() == era).findFirst().map(start -> prices.get(start.technologies()));
    }
}
