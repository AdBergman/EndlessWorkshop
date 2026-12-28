package ewshop.core.faction;

import ewshop.core.Building;
import ewshop.core.Building.Army;
import ewshop.core.Cost;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Things;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * What the page of a faction says about a District or an improvement.
 *
 * @param era        empty when it does not come with an Era
 * @param costs      all of them are paid
 * @param sources    each way lets a City build it; none means that nothing has to be researched, found or won
 * @param givesUnits come with it, once
 */
public record BuildingRow(Ref ref, Optional<Integer> era, List<Cost> costs, List<EffectLine> effects, List<Army> givesUnits, List<Source> sources) {

    /** In the order of their Eras. */
    public static List<BuildingRow> of(List<Building> buildings, Things things) {
        return buildings.stream().map(building -> of(building, things))
                .sorted(Comparator.comparing((BuildingRow row) -> row.era.orElse(0)).thenComparing(BuildingRow::ref, Ref.BY_NAME)).toList();
    }

    private static BuildingRow of(Building building, Things things) {
        List<EffectLine> effects = EffectLine.withoutRepeats(things.find(building.ref().key()).orElseThrow().effects());
        return new BuildingRow(building.ref(), building.era(), building.costs(), effects, building.givesUnits(), building.sources());
    }
}
