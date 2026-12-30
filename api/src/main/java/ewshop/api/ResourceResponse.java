package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Resource;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;
import org.jspecify.annotations.Nullable;

/**
 * A row of the resources and all that opens under it. The fields that are not explained here are those of {@link Resource}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record ResourceResponse(@NonNull Ref ref, @NonNull Resource.Group group, @NonNull Optional<List<Piece>> text,
                        Resource.@Nullable MarketPrice marketPrice, @NonNull List<EffectLine> booster,
                        @NonNull Optional<Resource.Extractor> extractor, @NonNull Optional<Ref> deposit, @NonNull List<Resource.Giver> givenBy,
                        @NonNull List<Ref> usedBy, @NonNull Optional<InTheFiles.Has> inFiles) {

    static ResourceResponse of(Resource resource, Codex codex) {
        return builder()
                .ref(resource.ref())
                .group(resource.group())
                .text(resource.text())
                .marketPrice(resource.marketPrice())
                .booster(resource.booster())
                .extractor(resource.extractor())
                .deposit(resource.deposit())
                .givenBy(resource.givenBy())
                .usedBy(resource.usedBy())
                .inFiles(codex.has(resource.ref()))
                .build();
    }
}
