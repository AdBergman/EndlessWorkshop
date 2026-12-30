package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class UnitsController {
    private final UnitsResponse units;

    UnitsController(GameData game, Codex codex) {
        units = UnitsResponse.of(game.units(), codex);
    }

    @GetMapping("/api/game/units")
    UnitsResponse units() {
        return units;
    }
}
