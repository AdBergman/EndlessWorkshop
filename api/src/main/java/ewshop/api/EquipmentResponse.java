package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.Ability;
import ewshop.domain.Equipment;
import ewshop.domain.LootPlace;
import java.util.List;

/** Everything that the list of equipment and one opened item show. The fields are those of {@link Equipment}. */
record EquipmentResponse(List<ItemResponse> items, List<Ability> abilities, List<LootPlace> loot, Equipment.Rules rules) {

    static EquipmentResponse of(Equipment equipment, Codex codex) {
        return new EquipmentResponse(equipment.items().stream().map(item -> ItemResponse.of(item, codex)).toList(), equipment.abilities(),
                equipment.loot(), equipment.rules());
    }
}
