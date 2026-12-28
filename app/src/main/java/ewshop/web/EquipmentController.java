package ewshop.web;

import ewshop.core.Equipment;
import ewshop.core.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class EquipmentController {
    private final Equipment equipment;

    EquipmentController(GameData game) {
        this.equipment = game.equipment();
    }

    /** Everything that the list of equipment and one opened item show. */
    @GetMapping("/api/game/equipment")
    Equipment equipment() {
        return equipment;
    }
}
