package ewshop.core.faction;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Building;
import ewshop.core.Building.Army;
import ewshop.core.Cities;
import ewshop.core.Cost;
import ewshop.core.District;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Things;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * What the page of a faction says about a District or an improvement.
 *
 * @param era        empty when it does not come with an Era
 * @param costs      all of them are paid
 * @param effects    without what one in the City does to the price of the next one there, if {@link Cost#grows} says it
 * @param sources    each way lets a City build it; none means that nothing has to be researched, found or won
 * @param givesUnits come with it, once
 */
public record BuildingRow(Ref ref, Optional<Integer> era, List<Cost> costs, List<EffectLine> effects, List<Army> givesUnits, List<Source> sources) {

    /** In the order of their Eras. */
    public static List<BuildingRow> of(List<Building> buildings, Cities cities, Things things) {
        Map<Ref, List<EffectLine>> priceChanges = cities.districts().stream()
                .collect(toMap(district -> district.building().ref(), District::priceChanges));
        return buildings.stream().map(building -> of(building, priceChanges.getOrDefault(building.ref(), List.of()), things))
                .sorted(Comparator.comparing((BuildingRow row) -> row.era.orElse(0)).thenComparing(BuildingRow::ref, Ref.BY_NAME)).toList();
    }

    private static BuildingRow of(Building building, List<EffectLine> priceChanges, Things things) {
        boolean priceSaysIt = building.costs().stream().anyMatch(cost -> cost.grows().isPresent());
        List<EffectLine> effects = things.find(building.ref().key()).orElseThrow().effects().stream()
                .filter(line -> !priceSaysIt || !priceChanges.contains(line)).toList();
        return new BuildingRow(building.ref(), building.era(), building.costs(), effects, building.givesUnits(), building.sources());
    }
}
