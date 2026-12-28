package ewshop.core;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * What an empire can agree on with another one, or declare to it. "You" is the empire that proposes it.
 *
 * @param signedByBoth  the other one has to agree. Without it, it is a declaration
 * @param turns         until it ends by itself; empty when it does not
 * @param price         what it costs to propose and to cancel, in one or two sentences
 * @param toPropose     the same in numbers
 * @param toCancel      empty when nobody can cancel it
 * @param onlyIf        what must hold first
 * @param notWhile      the relations between the two empires that forbid it
 * @param notIn         the same as words, such as War
 * @param ends          the treaty that it takes the place of
 * @param effects       null when the game file has them, but not in a way that can be right
 */
@Builder
public record Treaty(Ref ref, Optional<List<Piece>> text, boolean signedByBoth, Optional<Integer> turns, String price, Influence toPropose,
                     Optional<Influence> toCancel, Optional<String> onlyIf, Optional<String> notWhile, List<String> notIn, Optional<String> ends,
                     @Nullable List<EffectLine> effects) {

    /**
     * {@code base} and {@code perOpinion} for each point of your public opinion about the other empire, from -100 to 100. {@code lowest} and
     * {@code highest} are the two ends of that.
     *
     * @param most    after all changes it is never higher
     * @param changes what is not in the numbers yet, such as the Tidefalls, in whole phrases
     */
    public record Influence(BigDecimal base, BigDecimal perOpinion, BigDecimal lowest, BigDecimal highest, Optional<BigDecimal> most,
                            List<String> changes) {}
}
