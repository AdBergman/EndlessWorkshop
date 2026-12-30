package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.Treaties;
import ewshop.domain.Treaty;
import java.util.List;
import lombok.Builder;
import lombok.NonNull;

/** Everything that the table of treaties shows. The fields that are not explained here are those of {@link Treaties}. */
@Builder
record TreatiesResponse(@NonNull List<TreatyResponse> treaties, @NonNull List<Treaty.Discount> discounts, int lowestOpinion, int highestOpinion) {

    static TreatiesResponse of(Treaties treaties, Codex codex) {
        return builder()
                .treaties(treaties.all().stream().map(treaty -> TreatyResponse.of(treaty, codex)).toList())
                .discounts(treaties.discounts())
                .lowestOpinion(treaties.lowestOpinion())
                .highestOpinion(treaties.highestOpinion())
                .build();
    }
}
