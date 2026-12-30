package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Hero;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * A row of the heroes and all that opens under it. The fields that are not explained here are those of {@link Hero}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record HeroResponse(@NonNull Ref ref, @NonNull Optional<Ref> faction, @NonNull String heroClass, @NonNull Ref unitClass, @NonNull Hero.Numbers start,
                    @NonNull Hero.Numbers withGear, @NonNull Hero.Growth perLevel, int range, @NonNull List<Ref> gear, @NonNull List<Ref> traits,
                    @NonNull Ref councilorEffect, @NonNull List<Ref> abilities, @NonNull List<Ref> trees, @NonNull List<Source> sources,
                    boolean drawnWithPopulation, @NonNull Optional<List<Piece>> lore, @NonNull Optional<InTheFiles.Has> inFiles) {

    static HeroResponse of(Hero hero, Codex codex) {
        return builder()
                .ref(hero.ref())
                .faction(hero.faction())
                .heroClass(hero.heroClass())
                .unitClass(hero.unitClass())
                .start(hero.start())
                .withGear(hero.withGear())
                .perLevel(hero.perLevel())
                .range(hero.range())
                .gear(hero.gear())
                .traits(hero.traits())
                .councilorEffect(hero.councilorEffect())
                .abilities(hero.abilities())
                .trees(hero.trees())
                .sources(hero.sources())
                .drawnWithPopulation(hero.drawnWithPopulation())
                .lore(hero.lore())
                .inFiles(codex.has(hero.ref()))
                .build();
    }
}
