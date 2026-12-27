package ewshop.core;

import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * A resource that the market has.
 *
 * @param booster what it gives when it is spent on a Resource Booster; nothing for one that cannot be
 * @param usedBy  what is paid with it
 */
public record Resource(Ref ref, Group group, Optional<List<Piece>> text, @Nullable MarketPrice marketPrice, List<EffectLine> booster,
                       Optional<Extractor> extractor, List<Ref> usedBy) {

    public enum Group {
        LUXURY,
        STRATEGIC;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * @param first in Dust, while the market has none of it
     * @param rule  how the price goes on from there
     */
    public record MarketPrice(int first, String rule) {}

    public record Extractor(Ref ref, List<Cost> costs, List<EffectLine> effects) {}
}
