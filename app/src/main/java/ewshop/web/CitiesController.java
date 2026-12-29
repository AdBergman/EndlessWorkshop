package ewshop.web;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.core.Building;
import ewshop.core.Cities;
import ewshop.core.District;
import ewshop.core.GameData;
import ewshop.core.Resource;
import ewshop.core.codex.Codex;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CitiesController {
    private final CitiesAnswer cities;

    CitiesController(GameData game, Codex codex) {
        Cities read = game.cities();
        cities = new CitiesAnswer(ThingWithFiles.all(read.districts(), district -> district.building().ref(), codex),
                ThingWithFiles.all(read.improvements(), Building::ref, codex),
                ThingWithFiles.all(read.resources(), Resource::ref, codex), read);
    }

    record CitiesAnswer(List<ThingWithFiles<District>> districts, List<ThingWithFiles<Building>> improvements,
                        List<ThingWithFiles<Resource>> resources,
                        @JsonUnwrapped @JsonIgnoreProperties({"districts", "improvements", "resources"}) Cities others) {}

    /** Everything the cities page shows: Districts, improvements and resources. */
    @GetMapping("/api/game/cities")
    CitiesAnswer cities() {
        return cities;
    }
}
