package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Item;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * A row of the equipment and all that opens under it. The fields that are not explained here are those of {@link Item}.
 *
 * @param loot    the places in {@link EquipmentResponse#loot()} where it can be found
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record ItemResponse(@NonNull Ref ref, @NonNull Item.Type type, @NonNull Optional<String> heroClass, @NonNull Item.Rarity rarity,
                    @NonNull Map<String, Integer> bonus, @NonNull Optional<Integer> range, @NonNull List<Ref> abilities,
                    @NonNull Optional<Item.Sale> sale, boolean onePerEmpire, @NonNull List<Integer> loot, @NonNull List<Source> sources,
                    @NonNull Optional<List<Piece>> text, @NonNull Optional<InTheFiles.Has> inFiles) {

    static ItemResponse of(Item item, Codex codex) {
        return builder()
                .ref(item.ref())
                .type(item.type())
                .heroClass(item.heroClass())
                .rarity(item.rarity())
                .bonus(item.bonus())
                .range(item.range())
                .abilities(item.abilities())
                .sale(item.sale())
                .onePerEmpire(item.onePerEmpire())
                .loot(item.loot())
                .sources(item.sources())
                .text(item.text())
                .inFiles(codex.has(item.ref()))
                .build();
    }
}
