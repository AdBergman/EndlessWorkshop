package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TreatiesController {
    private final TreatiesResponse treaties;

    TreatiesController(GameData game, Codex codex) {
        treaties = TreatiesResponse.of(game.treaties(), codex);
    }

    @GetMapping("/api/game/treaties")
    TreatiesResponse treaties() {
        return treaties;
    }
}
