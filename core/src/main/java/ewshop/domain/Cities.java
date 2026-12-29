package ewshop.domain;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * @param notInPrices   the Districts that do not count when a price grows with the Districts of the City, by name
 * @param levelWeights  the Districts that count as more than one neighbour when another one levels up, by name
 * @param notForLevels  the Districts that do not count at all when another one levels up, by name
 * @param resourceRules what holds for every resource
 */
public record Cities(List<District> districts, List<NamedDistrict> notInPrices, List<LevelWeight> levelWeights, List<Ref> notForLevels,
                     List<Building> improvements, List<Resource> resources, ResourceRules resourceRules) {

    /** Districts and improvements. */
    public List<Building> buildings() {
        return Stream.concat(districts.stream().map(District::building), improvements.stream()).toList();
    }

    /** @param district empty for one that has no page, such as the City Hall */
    public record NamedDistrict(String name, Optional<Ref> district) {}

    /**
     * @param district empty for one that has no page
     * @param weight   it counts as so many
     * @param text     the game's own sentence for it
     */
    public record LevelWeight(String name, Optional<Ref> district, int weight, List<Ref> onlyFor, List<Piece> text) {}

    /**
     * @param buying  a buyer pays the market's price so many times
     * @param selling a seller gets it so many times
     * @param booster only a resource that has a booster can be used for one
     * @param onEveryDeposit what a deposit does, if it is the same for all of them; else empty
     */
    public record ResourceRules(@Nullable BigDecimal buying, @Nullable BigDecimal selling, @Nullable Booster booster,
                                List<EffectLine> onEveryDeposit) {}

    /**
     * What a Resource Booster costs, in its resource, and how long it lasts.
     *
     * @param leastCities           so many Cities count at least
     * @param forEachOtherTerritory for each Territory beyond one for each City
     * @param turns                 it lasts so long at every speed of the game
     * @param followsSpeed          its price is another one at another speed
     */
    public record Booster(int forEachCity, int leastCities, int forEachOtherTerritory, int turns, boolean followsSpeed) {}
}
