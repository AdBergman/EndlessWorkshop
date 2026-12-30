package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Combat;
import ewshop.domain.Cost;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Source.Way;
import ewshop.domain.Unit;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;
import org.jspecify.annotations.Nullable;

/**
 * A row of the units page and all that opens under it. The fields that are not explained here are those of {@link Unit}.
 *
 * @param sources every way to get it but evolving, which {@code evolvesFrom} says already
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record UnitResponse(@NonNull Ref ref, @NonNull Optional<Ref> faction, @NonNull Ref unitClass, int tier, @NonNull Optional<Ref> evolvesFrom,
                    @Nullable Combat combat, int range, @Nullable Integer upkeep, boolean fromTheStart, @NonNull Optional<Integer> era,
                    @NonNull List<Cost> costs, @NonNull List<Ref> abilities, @NonNull List<Source> sources,
                    @NonNull Optional<List<Piece>> lore, @NonNull Optional<InTheFiles.Has> inFiles) {

    static UnitResponse of(Unit unit, Codex codex) {
        return builder()
                .ref(unit.ref())
                .faction(unit.faction())
                .unitClass(unit.unitClass())
                .tier(unit.tier())
                .evolvesFrom(unit.evolvesFrom())
                .combat(unit.combat())
                .range(unit.range())
                .upkeep(unit.upkeep())
                .fromTheStart(unit.fromTheStart())
                .era(unit.era())
                .costs(unit.costs())
                .abilities(unit.abilities())
                .sources(unit.sources().stream().filter(source -> source.way() != Way.EVOLUTION).toList())
                .lore(unit.lore())
                .inFiles(codex.has(unit.ref()))
                .build();
    }
}
