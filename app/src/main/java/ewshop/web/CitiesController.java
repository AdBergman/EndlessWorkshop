package ewshop.web;

import ewshop.core.Cities;
import ewshop.core.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CitiesController {
    private final Cities cities;

    CitiesController(GameData game) {
        this.cities = game.cities();
    }

    /** Everything the cities page shows: Districts, improvements and resources. */
    @GetMapping("/api/game/cities")
    Cities cities() {
        return cities;
    }
}
