package ewshop.core;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * A resource that the market has.
 *
 * @param booster what it gives when it is spent on a Resource Booster; nothing for one that cannot be
 * @param givenBy the improvements and Districts that give it to the empire each turn. What digs it up is the extractor
 * @param usedBy  what is paid with it
 */
public record Resource(Ref ref, Group group, Optional<List<Piece>> text, @Nullable MarketPrice marketPrice, List<EffectLine> booster,
                       Optional<Extractor> extractor, List<Ref> givenBy, List<Ref> usedBy) {

    public enum Group {
        LUXURY,
        STRATEGIC;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * @param first   in Dust, while the market has none of it
     * @param rule    how the price goes on from there
     * @param atStock what it falls to while nobody buys, before the share of the buyer and the seller; empty when the site cannot tell
     */
    public record MarketPrice(int first, String rule, List<AtStock> atStock) {}

    public record AtStock(int stock, BigDecimal price) {}

    public record Extractor(Ref ref, List<Cost> costs, List<EffectLine> effects) {}
}
