package ewshop.domain.faction;

import static java.util.stream.Collectors.toMap;

import ewshop.domain.Building;
import ewshop.domain.Building.Army;
import ewshop.domain.Cities;
import ewshop.domain.Cost;
import ewshop.domain.District;
import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Things;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * What the page of a faction says about a District or an improvement.
 *
 * @param era        empty when it does not come with an Era
 * @param costs      all of them are paid
 * @param effects    without what one in the City does to the price of the next one there, if {@link Cost#grows()} says it
 * @param sources    each way lets a City build it; none means that nothing has to be researched, found or won
 * @param givesUnits come with it, once
 */
public record BuildingRow(Ref ref, Optional<Integer> era, List<Cost> costs, List<EffectLine> effects, List<Army> givesUnits,
                          Optional<ForOthers> forOthers, List<Source> sources) {

    /** In the order of their Eras. */
    public static List<BuildingRow> of(List<Building> buildings, Cities cities, Things things) {
        Map<Ref, List<EffectLine>> priceChanges = cities.districts().stream()
                .collect(toMap(district -> district.building().ref(), District::priceChanges));
        return buildings.stream().map(building -> of(building, priceChanges.getOrDefault(building.ref(), List.of()), cities, things))
                .sorted(Comparator.comparing((BuildingRow row) -> row.era.orElse(0)).thenComparing(BuildingRow::ref, Ref.BY_NAME)).toList();
    }

    private static BuildingRow of(Building building, List<EffectLine> priceChanges, Cities cities, Things things) {
        boolean priceSaysIt = building.costs().stream().anyMatch(cost -> cost.grows().isPresent());
        List<EffectLine> effects = things.find(building.ref().key()).orElseThrow().effects().stream()
                .filter(line -> !priceSaysIt || !priceChanges.contains(line)).toList();
        Optional<ForOthers> forOthers = ForOthers.mostCommonOf(cities.buildings().stream()
                .filter(other -> other.ref().name().equals(building.ref().name()) && !other.equals(building))
                .map(other -> new ForOthers(other.onlyFor().size(), other.era(), doesTheSame(building, other))));
        return new BuildingRow(building.ref(), building.era(), building.costs(), effects, building.givesUnits(), forOthers, building.sources());
    }

    private static boolean doesTheSame(Building one, Building other) {
        return one.effects().equals(other.effects()) && one.costs().equals(other.costs()) && one.givesUnits().equals(other.givesUnits());
    }
}
