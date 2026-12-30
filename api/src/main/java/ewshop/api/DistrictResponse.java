package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Building;
import ewshop.domain.District;
import ewshop.domain.EffectLine;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * A row of the Districts and all that opens under it. The fields that are not explained here are those of {@link District}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record DistrictResponse(@NonNull Building building, @NonNull Optional<String> builtBy, @NonNull List<District.Adjacency> adjacency,
                        @NonNull List<EffectLine> priceChanges, @NonNull List<District.Rule> placement, @NonNull List<District.Level> levels,
                        @NonNull Optional<String> doubt, @NonNull List<District.TraitChanges> traits, @NonNull Optional<InTheFiles.Has> inFiles) {

    static DistrictResponse of(District district, Codex codex) {
        return builder()
                .building(district.building())
                .builtBy(district.builtBy())
                .adjacency(district.adjacency())
                .priceChanges(district.priceChanges())
                .placement(district.placement())
                .levels(district.levels())
                .doubt(district.doubt())
                .traits(district.traits())
                .inFiles(codex.has(district.building().ref()))
                .build();
    }
}
