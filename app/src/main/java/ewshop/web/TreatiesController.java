package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Treaty;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TreatiesController {
    private final TreatiesAnswer treaties;

    TreatiesController(GameData game) {
        treaties = new TreatiesAnswer(game.treaties());
    }

    record TreatiesAnswer(List<Treaty> treaties) {}

    /** Everything that the table of treaties shows. */
    @GetMapping("/api/game/treaties")
    TreatiesAnswer treaties() {
        return treaties;
    }
}
