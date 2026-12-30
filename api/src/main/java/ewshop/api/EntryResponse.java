package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.Entry;
import ewshop.application.codex.Entry.Asking;
import ewshop.application.codex.Entry.Brought;
import ewshop.application.codex.Entry.Cause;
import ewshop.application.codex.Entry.Origin;
import ewshop.application.codex.Entry.Same;
import ewshop.application.codex.InTheFiles;
import ewshop.application.codex.Owner;
import ewshop.application.codex.People;
import ewshop.domain.Active;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.codex.AsTheGameHasIt.OutOfDate;
import ewshop.domain.codex.CouncilPeople;
import ewshop.domain.codex.Status;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * All that the Codex says about one thing. The fields that are not explained here are those of {@link Entry}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 * @param page    what opens in its place, for a higher level of a District and for the key of an old link
 */
@Builder
record EntryResponse(@NonNull Ref ref, @NonNull Optional<Ref> faction, @NonNull Optional<List<Piece>> text,
                     @NonNull Optional<String> alsoCalled, @NonNull Optional<OutOfDate> outOfDate, boolean onlyADraft,
                     @NonNull Optional<List<EffectLine>> effects, @NonNull Optional<List<EffectLine>> never,
                     @NonNull Optional<List<Piece>> lore, @NonNull Optional<Status> status, @NonNull Optional<Active> active,
                     @NonNull Optional<People> people, @NonNull Optional<String> councilor, @NonNull Optional<Integer> points,
                     @NonNull Optional<Integer> era, boolean ruleOfBattle, boolean notInTheStandardGame,
                     @NonNull Optional<List<Owner>> whoHas, @NonNull Optional<CouncilPeople> council,
                     @NonNull Optional<List<Cause>> broughtBy, @NonNull Optional<List<Cause>> spreadBy, @NonNull Optional<Origin> origin,
                     @NonNull Optional<List<Cause>> takenAwayBy, @NonNull Optional<List<Brought>> brings,
                     @NonNull Optional<List<Ref>> neededBy, @NonNull Optional<List<Ref>> notWith,
                     @NonNull Optional<List<Asking>> askedForBy, @NonNull Optional<List<Ref>> takesTheEffectOf,
                     @NonNull Optional<List<Ref>> namedIn, @NonNull Optional<List<Same>> sameName,
                     @NonNull Optional<InTheFiles.Has> inFiles, @NonNull Optional<Ref> page) {

    static EntryResponse of(Entry entry, Optional<Ref> page, Codex codex) {
        return builder()
                .ref(entry.ref())
                .faction(entry.faction())
                .text(entry.text())
                .alsoCalled(entry.alsoCalled())
                .outOfDate(entry.outOfDate())
                .onlyADraft(entry.onlyADraft())
                .effects(entry.effects())
                .never(entry.never())
                .lore(entry.lore())
                .status(entry.status())
                .active(entry.active())
                .people(entry.people())
                .councilor(entry.councilor())
                .points(entry.points())
                .era(entry.era())
                .ruleOfBattle(entry.ruleOfBattle())
                .notInTheStandardGame(entry.notInTheStandardGame())
                .whoHas(entry.whoHas())
                .council(entry.council())
                .broughtBy(entry.broughtBy())
                .spreadBy(entry.spreadBy())
                .origin(entry.origin())
                .takenAwayBy(entry.takenAwayBy())
                .brings(entry.brings())
                .neededBy(entry.neededBy())
                .notWith(entry.notWith())
                .askedForBy(entry.askedForBy())
                .takesTheEffectOf(entry.takesTheEffectOf())
                .namedIn(entry.namedIn())
                .sameName(entry.sameName())
                .inFiles(codex.has(entry.ref()))
                .page(page)
                .build();
    }
}
