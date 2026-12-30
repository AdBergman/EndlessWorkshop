package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CitiesController {
    private final CitiesResponse cities;

    CitiesController(GameData game, Codex codex) {
        cities = CitiesResponse.of(game.cities(), codex);
    }

    @GetMapping("/api/game/cities")
    CitiesResponse cities() {
        return cities;
    }
}
