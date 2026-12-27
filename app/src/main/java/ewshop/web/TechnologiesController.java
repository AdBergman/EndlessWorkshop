package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Technologies;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TechnologiesController {
    private final Technologies technologies;

    TechnologiesController(GameData game) {
        this.technologies = game.technologies();
    }

    /** Everything the technologies page shows: the table, one opened technology, comparisons and the plan. */
    @GetMapping("/api/game/technologies")
    Technologies technologies() {
        return technologies;
    }
}
