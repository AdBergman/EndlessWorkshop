package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HeroesController {
    private final HeroesResponse heroes;

    HeroesController(GameData game, Codex codex) {
        heroes = HeroesResponse.of(game.heroes(), codex);
    }

    @GetMapping("/api/game/heroes")
    HeroesResponse heroes() {
        return heroes;
    }
}
