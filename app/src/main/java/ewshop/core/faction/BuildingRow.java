package ewshop.core.faction;

import ewshop.core.Building;
import ewshop.core.Building.Army;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.Things;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * What the page of a faction says about a District or an improvement that belongs to it.
 *
 * @param era        empty when it does not come with an Era
 * @param givesUnits come with it, once
 */
public record BuildingRow(Ref ref, Optional<Integer> era, List<EffectLine> effects, List<Army> givesUnits) {

    /** In the order of their Eras. */
    public static List<BuildingRow> of(List<Building> buildings, Things things) {
        return buildings.stream().map(building -> of(building, things))
                .sorted(Comparator.comparing((BuildingRow row) -> row.era.orElse(0)).thenComparing(BuildingRow::ref, Ref.BY_NAME)).toList();
    }

    private static BuildingRow of(Building building, Things things) {
        List<EffectLine> effects = things.find(building.ref().key()).orElseThrow().effects();
        return new BuildingRow(building.ref(), building.era(), effects, building.givesUnits());
    }
}
