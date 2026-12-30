package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.BuildingRow;
import ewshop.domain.faction.HeroRow;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.MinorFaction.Alliance;
import ewshop.domain.faction.MinorFaction.Elder;
import ewshop.domain.faction.MinorFaction.Joining;
import ewshop.domain.faction.MinorFaction.Temper;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.UnitRow;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * The page of a faction that players meet in villages. The fields that are not explained here are those of {@link MinorFaction}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record MinorFactionResponse(@NonNull Ref ref, @NonNull Temper temper, @NonNull List<Piece> introduction, @NonNull List<Alliance> alliance,
                            @NonNull Elder elder, @NonNull Joining joining, @NonNull List<UnitRow> units, @NonNull List<HeroRow> heroes,
                            @NonNull List<BuildingRow> buildings, @NonNull List<Population> populations, @NonNull List<Ref> quests,
                            @NonNull Optional<InTheFiles.Has> inFiles) implements FactionResponse {

    static MinorFactionResponse of(MinorFaction faction, Codex codex) {
        return builder()
                .ref(faction.ref())
                .temper(faction.temper())
                .introduction(faction.introduction())
                .alliance(faction.alliance())
                .elder(faction.elder())
                .joining(faction.joining())
                .units(faction.units())
                .heroes(faction.heroes())
                .buildings(faction.buildings())
                .populations(faction.populations())
                .quests(faction.quests())
                .inFiles(codex.has(faction.ref()))
                .build();
    }
}
