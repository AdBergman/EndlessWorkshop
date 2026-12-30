package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Treaty;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * A row of the treaties and all that opens under it. The fields that are not explained here are those of {@link Treaty}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 */
@Builder
record TreatyResponse(@NonNull Ref ref, @NonNull Optional<List<Piece>> text, @NonNull Optional<String> alsoCalled, boolean signedByBoth,
                      @NonNull Optional<Integer> turns, boolean turnsNotKnown, @NonNull Optional<Integer> truce, @NonNull Treaty.Price toPropose,
                      @NonNull Optional<Treaty.Price> toRevoke, @NonNull List<Treaty.Condition> conditions, @NonNull List<Treaty.Condition> instead,
                      boolean eitherWay, @NonNull List<String> notIn, @NonNull List<Ref> ends, @NonNull List<EffectLine> effects,
                      @NonNull List<Treaty.OpinionChange> opinions, @NonNull Optional<Treaty.Tribute> tribute, @NonNull List<String> notCertain,
                      @NonNull Optional<InTheFiles.Has> inFiles) {

    static TreatyResponse of(Treaty treaty, Codex codex) {
        return builder()
                .ref(treaty.ref())
                .text(treaty.text())
                .alsoCalled(treaty.alsoCalled())
                .signedByBoth(treaty.signedByBoth())
                .turns(treaty.turns())
                .turnsNotKnown(treaty.turnsNotKnown())
                .truce(treaty.truce())
                .toPropose(treaty.toPropose())
                .toRevoke(treaty.toRevoke())
                .conditions(treaty.conditions())
                .instead(treaty.instead())
                .eitherWay(treaty.eitherWay())
                .notIn(treaty.notIn())
                .ends(treaty.ends())
                .effects(treaty.effects())
                .opinions(treaty.opinions())
                .tribute(treaty.tribute())
                .notCertain(treaty.notCertain())
                .inFiles(codex.has(treaty.ref()))
                .build();
    }
}
