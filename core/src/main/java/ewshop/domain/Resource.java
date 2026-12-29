package ewshop.domain;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * A resource that the market has.
 *
 * @param booster what it gives when it is spent on a Resource Booster; nothing for one that cannot be
 * @param deposit where it lies on the map
 * @param givenBy what else gives it than its extractor, by name
 * @param usedBy  what is paid with it
 */
public record Resource(Ref ref, Group group, Optional<List<Piece>> text, @Nullable MarketPrice marketPrice, List<EffectLine> booster,
                       Optional<Extractor> extractor, Optional<Ref> deposit, List<Giver> givenBy, List<Ref> usedBy) {

    public enum Group {
        LUXURY,
        STRATEGIC;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * @param first         in Dust, while the market has none of it
     * @param least         it never falls below this
     * @param forEachBought each one bought there in the last so many turns adds so much
     * @param atStock       what it falls to while nobody buys, before the share of the buyer and the seller; empty when the site cannot tell
     */
    public record MarketPrice(int first, int least, int forEachBought, int turns, List<AtStock> atStock) {}

    public record AtStock(int stock, BigDecimal price) {}

    /** @param effects the lines about this resource */
    public record Giver(Ref ref, Optional<Ref> faction, List<EffectLine> effects) {}

    public record Extractor(Ref ref, List<Cost> costs, List<EffectLine> effects) {}
}
