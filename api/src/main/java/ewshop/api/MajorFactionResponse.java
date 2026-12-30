package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.BuildingRow;
import ewshop.domain.faction.FactionAction;
import ewshop.domain.faction.HeroRow;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MajorFaction.CannotHave;
import ewshop.domain.faction.MajorFaction.Card;
import ewshop.domain.faction.MajorFaction.Explained;
import ewshop.domain.faction.MajorFaction.Gauge;
import ewshop.domain.faction.MajorFaction.Power;
import ewshop.domain.faction.MajorFaction.PriceRule;
import ewshop.domain.faction.MajorFaction.Seat;
import ewshop.domain.faction.MajorFaction.Trait;
import ewshop.domain.faction.MajorFaction.Version;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.Stance;
import ewshop.domain.faction.Story;
import ewshop.domain.faction.TechnologyRow;
import ewshop.domain.faction.UnitRow;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * The page of a faction that a player can choose. The fields that are not explained here are those of {@link MajorFaction}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record MajorFactionResponse(@NonNull Ref ref, @NonNull String quote, @NonNull List<Piece> introduction, @NonNull List<Piece> summary,
                            @NonNull List<Piece> lore, @NonNull String affinity, @NonNull List<EffectLine> affinityEffects,
                            @NonNull String difficulty, @NonNull String archetype, @NonNull List<Piece> archetypeText,
                            @NonNull String leader, @NonNull List<Card> howItPlays, @NonNull List<Trait> traits,
                            @NonNull List<Ref> startsWith, @NonNull List<Explained> playedByTheComputer, @NonNull List<Gauge> gauges,
                            @NonNull Optional<Card> beforeTheStances, @NonNull List<Stance> stances, @NonNull List<FactionAction> actions,
                            @NonNull List<Power> otherPowers, @NonNull Optional<List<Piece>> howProjectsArePaid,
                            @NonNull Optional<Integer> highestLevel, @NonNull List<PriceRule> prices, @NonNull List<Explained> terms,
                            @NonNull List<Seat> ownSeats, @NonNull List<UnitRow> units, @NonNull List<HeroRow> heroes,
                            @NonNull List<TechnologyRow> technologies, @NonNull List<BuildingRow> buildings,
                            @NonNull List<BuildingRow> sharedBuildings, @NonNull CannotHave cannotHave,
                            @NonNull List<Population> populations, @NonNull Story story, @NonNull List<Version> versions,
                            @NonNull Optional<InTheFiles.Has> inFiles) implements FactionResponse {

    static MajorFactionResponse of(MajorFaction faction, Codex codex) {
        return builder()
                .ref(faction.ref())
                .quote(faction.quote())
                .introduction(faction.introduction())
                .summary(faction.summary())
                .lore(faction.lore())
                .affinity(faction.affinity())
                .affinityEffects(faction.affinityEffects())
                .difficulty(faction.difficulty())
                .archetype(faction.archetype())
                .archetypeText(faction.archetypeText())
                .leader(faction.leader())
                .howItPlays(faction.howItPlays())
                .traits(faction.traits())
                .startsWith(faction.startsWith())
                .playedByTheComputer(faction.playedByTheComputer())
                .gauges(faction.gauges())
                .beforeTheStances(faction.beforeTheStances())
                .stances(faction.stances())
                .actions(faction.actions())
                .otherPowers(faction.otherPowers())
                .howProjectsArePaid(faction.howProjectsArePaid())
                .highestLevel(faction.highestLevel())
                .prices(faction.prices())
                .terms(faction.terms())
                .ownSeats(faction.ownSeats())
                .units(faction.units())
                .heroes(faction.heroes())
                .technologies(faction.technologies())
                .buildings(faction.buildings())
                .sharedBuildings(faction.sharedBuildings())
                .cannotHave(faction.cannotHave())
                .populations(faction.populations())
                .story(faction.story())
                .versions(faction.versions())
                .inFiles(codex.has(faction.ref()))
                .build();
    }
}
