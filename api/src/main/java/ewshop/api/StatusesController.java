package ewshop.api;

import ewshop.domain.GameData;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class StatusesController {
    private final Map<String, String> words;

    StatusesController(GameData game) {
        words = game.statusWords();
    }

    /** What stands in brackets behind the name of a status, by its key. */
    @GetMapping("/api/game/statuses")
    Map<String, String> statuses() {
        return words;
    }
}
