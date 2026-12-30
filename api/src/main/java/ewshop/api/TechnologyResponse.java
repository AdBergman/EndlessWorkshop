package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.EffectLine;
import ewshop.domain.Gift;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Technology;
import ewshop.domain.Unlock;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * A row of the technologies and all that opens under it. The fields that are not explained here are those of {@link Technology}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record TechnologyResponse(@NonNull Ref ref, @NonNull Optional<Integer> era, @NonNull String field, @NonNull List<Ref> onlyFor,
                          @NonNull Optional<Integer> lowestPrice, @NonNull List<Unlock> unlocks, @NonNull List<Gift> gives,
                          @NonNull List<EffectLine> effects, @NonNull List<Ref> requires, @NonNull List<Ref> excludes,
                          @NonNull List<Source> sources, @NonNull Optional<List<Piece>> lore, @NonNull Optional<InTheFiles.Has> inFiles) {

    static TechnologyResponse of(Technology technology, Codex codex) {
        return builder()
                .ref(technology.ref())
                .era(technology.era())
                .field(technology.field())
                .onlyFor(technology.onlyFor())
                .lowestPrice(technology.lowestPrice())
                .unlocks(technology.unlocks())
                .gives(technology.gives())
                .effects(technology.effects())
                .requires(technology.requires())
                .excludes(technology.excludes())
                .sources(technology.sources())
                .lore(technology.lore())
                .inFiles(codex.has(technology.ref()))
                .build();
    }
}
