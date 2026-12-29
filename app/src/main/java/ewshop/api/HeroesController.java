package ewshop.api;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import ewshop.domain.Hero;
import ewshop.domain.Heroes;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HeroesController {
    private final HeroesAnswer heroes;

    HeroesController(GameData game, Codex codex) {
        Heroes read = game.heroes();
        heroes = new HeroesAnswer(ThingWithFiles.all(read.heroes(), Hero::ref, codex), read);
    }

    record HeroesAnswer(List<ThingWithFiles<Hero>> heroes, @JsonUnwrapped @JsonIgnoreProperties("heroes") Heroes others) {}

    /** Everything that the lists of heroes and of their skills show, and one opened hero, skill or tree. */
    @GetMapping("/api/game/heroes")
    HeroesAnswer heroes() {
        return heroes;
    }
}
