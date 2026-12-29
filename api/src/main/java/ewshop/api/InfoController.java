package ewshop.api;

import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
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
    record Info(String gameVersion, int leftOut, List<MajorFaction> majorFactions, int eras) {}

    /** @param noUseFor the yields that are worth nothing to it, such as Food for who never eats */
    record MajorFaction(Kind kind, String key, String name, List<Yield.Kind> noUseFor) {}

    @GetMapping("/api/game/info")
    Info info() {
        List<MajorFaction> majorFactions = game.things().majorFactions().stream().map(this::majorFaction).toList();
        return new Info(game.version().game(), game.leftOut().size(), majorFactions, game.technologies().eras().size() + 1);
    }

    private MajorFaction majorFaction(Ref faction) {
        return new MajorFaction(faction.kind(), faction.key(), faction.name(), game.noUseFor().getOrDefault(faction.key(), List.of()));
    }
}
