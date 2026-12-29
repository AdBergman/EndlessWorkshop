package ewshop.api;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.application.codex.Codex;
import ewshop.domain.Equipment;
import ewshop.domain.GameData;
import ewshop.domain.Item;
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
