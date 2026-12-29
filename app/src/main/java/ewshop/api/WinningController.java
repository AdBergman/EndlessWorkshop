package ewshop.api;

import ewshop.domain.GameData;
import ewshop.domain.Winning;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class WinningController {
    private final Winning winning;

    WinningController(GameData game) {
        winning = game.winning();
    }

    /** Everything that the page Victory shows. */
    @GetMapping("/api/game/winning")
    Winning winning() {
        return winning;
    }
}
