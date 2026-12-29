package ewshop.gamefile;

import ewshop.domain.Building;
import ewshop.domain.Cities;
import ewshop.domain.District;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Things;
import ewshop.domain.Units;
import java.util.Comparator;
import java.util.List;

/** Puts together what a City builds, and the resources it needs for that. */
final class CityReader {
    private final Catalogue catalogue;
    private final BadRecords bad;
    private final BuildingReader buildings;
    private final DistrictReader districts;
    private final ResourceReader resources;

    CityReader(Catalogue catalogue, BadRecords bad, BuildingReader buildings, DistrictReader districts, ResourceReader resources) {
        this.catalogue = catalogue;
        this.bad = bad;
        this.buildings = buildings;
        this.districts = districts;
        this.resources = resources;
    }

    Cities read(Things things, Units units) {
        List<District> allDistricts = districts.read();
        List<Building> improvements = improvements(things);
        return new Cities(allDistricts, districts.notInPrices(), districts.levelWeights(), districts.notForLevels(),
                improvements, resources.read(things, units, allDistricts, improvements), resources.rules(things));
    }

    private List<Building> improvements(Things things) {
        return catalogue.all().stream().filter(entry -> entry.listed() && entry.ref().kind() == Kind.IMPROVEMENT)
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "improvement", () -> improvement(entry, things)).stream())
                .sorted(Comparator.comparing(Building::ref, Ref.BY_NAME)).toList();
    }

    private Building improvement(Catalogue.Entry entry, Things things) {
        return buildings.building(entry, things.find(entry.ref().key()).orElseThrow().effects(), List.of());
    }
}
