package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Ref;
import java.util.List;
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
     * @param majorFactions the factions a player can choose, by name
     * @param eras        how many Eras a game has
     */
    record Info(String gameVersion, int leftOut, List<Ref> majorFactions, int eras) {}

    @GetMapping("/api/game/info")
    Info info() {
        return new Info(game.version().game(), game.leftOut().size(), game.things().majorFactions(), game.technologies().eras().size() + 1);
    }
}
