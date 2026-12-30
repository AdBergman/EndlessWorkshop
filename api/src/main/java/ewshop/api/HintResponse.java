package ewshop.api;

import ewshop.application.hint.Hint;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * What stands in the tooltip of a name. The fields that are not explained here are those of {@link Hint}.
 *
 * @param page what opens in its place, for a higher level of a District and for the key of an old link
 */
@Builder
record HintResponse(@NonNull Ref ref, @NonNull String is, @NonNull Optional<Ref> faction, @NonNull Optional<List<Piece>> text,
                    @NonNull List<EffectLine> effects, @NonNull Optional<List<EffectLine>> never, @NonNull Optional<String> from,
                    @NonNull Optional<Ref> page) {

    static HintResponse of(Hint hint, Optional<Ref> page) {
        return builder()
                .ref(hint.ref())
                .is(hint.is())
                .faction(hint.faction())
                .text(hint.text())
                .effects(hint.effects())
                .never(hint.never())
                .from(hint.from())
                .page(page)
                .build();
    }
}
