package ewshop.web;

import ewshop.core.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class InfoController {
    private final GameData game;

    InfoController(GameData game) {
        this.game = game;
    }

    /** @param gameVersion the version of the game that the numbers on this site come from */
    record Info(String gameVersion) {}

    @GetMapping("/api/game/info")
    Info info() {
        return new Info(game.version().game());
    }
}
