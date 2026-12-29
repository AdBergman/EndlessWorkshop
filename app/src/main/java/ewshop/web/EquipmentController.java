package ewshop.web;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.core.Equipment;
import ewshop.core.GameData;
import ewshop.core.Item;
import ewshop.core.codex.Codex;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class EquipmentController {
    private final EquipmentAnswer equipment;

    EquipmentController(GameData game, Codex codex) {
        Equipment read = game.equipment();
        equipment = new EquipmentAnswer(ThingWithFiles.all(read.items(), Item::ref, codex), read);
    }

    record EquipmentAnswer(List<ThingWithFiles<Item>> items, @JsonUnwrapped @JsonIgnoreProperties("items") Equipment others) {}

    /** Everything that the list of equipment and one opened item show. */
    @GetMapping("/api/game/equipment")
    EquipmentAnswer equipment() {
        return equipment;
    }
}
