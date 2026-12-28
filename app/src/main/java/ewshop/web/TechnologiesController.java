package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.OldTechnologies;
import ewshop.core.Technologies;
import java.util.Map;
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

    /** The names of technologies by the keys that are gone. The report of an old game still has them. */
    @GetMapping("/api/game/technologies/dropped")
    Map<String, String> dropped() {
        return OldTechnologies.namesOfDroppedKeys();
    }
}
