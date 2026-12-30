package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class EquipmentController {
    private final EquipmentResponse equipment;

    EquipmentController(GameData game, Codex codex) {
        equipment = EquipmentResponse.of(game.equipment(), codex);
    }

    @GetMapping("/api/game/equipment")
    EquipmentResponse equipment() {
        return equipment;
    }
}
