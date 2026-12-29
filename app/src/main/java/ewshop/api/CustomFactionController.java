package ewshop.api;

import ewshop.domain.GameData;
import ewshop.domain.faction.CustomFaction;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CustomFactionController {
    private final CustomFaction customFaction;

    CustomFactionController(GameData game) {
        customFaction = game.customFaction();
    }

    /** What a player can put a faction together from, and what each part costs. */
    @GetMapping("/api/game/custom-faction")
    CustomFaction customFaction() {
        return customFaction;
    }
}
