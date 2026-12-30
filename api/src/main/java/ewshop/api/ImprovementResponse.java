package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Building;
import ewshop.domain.Cost;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Yield;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * A row of the improvements and all that opens under it. The fields that are not explained here are those of {@link Building}. What a District
 * has in common with an improvement is a Building in its row, for there it has nothing more: {@link DistrictResponse}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record ImprovementResponse(@NonNull Ref ref, @NonNull Optional<Integer> era, @NonNull List<Building.FactionEra> eraByFaction,
                           @NonNull List<Ref> onlyFor, @NonNull Optional<Ref> standsFor, @NonNull Optional<Building.Limit> limit,
                           @NonNull List<Cost> costs, @NonNull List<Yield> yields, @NonNull List<Yield.Kind> saves,
                           @NonNull List<Building.Line> effects, @NonNull List<Building.Army> givesUnits, @NonNull List<Source> sources,
                           @NonNull Optional<List<Piece>> lore, @NonNull Optional<InTheFiles.Has> inFiles) {

    static ImprovementResponse of(Building improvement, Codex codex) {
        return builder()
                .ref(improvement.ref())
                .era(improvement.era())
                .eraByFaction(improvement.eraByFaction())
                .onlyFor(improvement.onlyFor())
                .standsFor(improvement.standsFor())
                .limit(improvement.limit())
                .costs(improvement.costs())
                .yields(improvement.yields())
                .saves(improvement.saves())
                .effects(improvement.effects())
                .givesUnits(improvement.givesUnits())
                .sources(improvement.sources())
                .lore(improvement.lore())
                .inFiles(codex.has(improvement.ref()))
                .build();
    }
}
