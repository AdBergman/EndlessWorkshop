package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.Cities;
import ewshop.domain.Ref;
import java.util.List;

/** Everything the cities page shows: Districts, improvements and resources. The fields are those of {@link Cities}. */
record CitiesResponse(List<DistrictResponse> districts, List<ImprovementResponse> improvements, List<ResourceResponse> resources,
                      List<Cities.NamedDistrict> notInPrices, List<Cities.LevelWeight> levelWeights, List<Ref> notForLevels,
                      Cities.ResourceRules resourceRules) {

    static CitiesResponse of(Cities cities, Codex codex) {
        return new CitiesResponse(cities.districts().stream().map(district -> DistrictResponse.of(district, codex)).toList(),
                cities.improvements().stream().map(improvement -> ImprovementResponse.of(improvement, codex)).toList(),
                cities.resources().stream().map(resource -> ResourceResponse.of(resource, codex)).toList(),
                cities.notInPrices(), cities.levelWeights(), cities.notForLevels(), cities.resourceRules());
    }
}
