package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.old.OldTechnologies;
import ewshop.domain.GameData;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TechnologiesController {
    private final TechnologiesResponse technologies;

    TechnologiesController(GameData game, Codex codex) {
        technologies = TechnologiesResponse.of(game.technologies(), codex);
    }

    @GetMapping("/api/game/technologies")
    TechnologiesResponse technologies() {
        return technologies;
    }

    /** The names of technologies by the keys that are gone. The report of an old game still has them. */
    @GetMapping("/api/game/technologies/dropped")
    Map<String, String> dropped() {
        return OldTechnologies.namesOfDroppedKeys();
    }
}
