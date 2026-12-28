package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Heroes;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HeroesController {
    private final Heroes heroes;

    HeroesController(GameData game) {
        this.heroes = game.heroes();
    }

    /** Everything that the lists of heroes and of their skills show, and one opened hero, skill or tree. */
    @GetMapping("/api/game/heroes")
    Heroes heroes() {
        return heroes;
    }
}
