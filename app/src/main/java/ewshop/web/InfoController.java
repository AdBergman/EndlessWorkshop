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

    /**
     * @param gameVersion the version of the game that the numbers on this site come from
     * @param leftOut     how much of the game data could not be read. The log says what; a release looks at this number
     */
    record Info(String gameVersion, int leftOut) {}

    @GetMapping("/api/game/info")
    Info info() {
        return new Info(game.version().game(), game.leftOut().size());
    }
}
