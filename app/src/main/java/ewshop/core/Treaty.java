package ewshop.core;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.Builder;

/**
 * What an empire can agree on with another one, or declare to it. "You" is the empire that proposes it.
 *
 * @param signedByBoth  the other one has to agree. Without it, it is a declaration
 * @param turns         until it ends by itself; empty when it does not
 * @param truce         it ends a war, and the truce after that has so many turns
 * @param toPropose     what it costs
 * @param toCancel      empty when nobody can cancel it
 * @param conditions    what must hold first
 * @param instead       any of them lets you do without the conditions
 * @param eitherWay     what the conditions ask of the two empires can also be the other way round
 * @param notIn         the relations between the two empires that forbid it, such as War
 * @param ends          the treaties that it takes the place of
 * @param effects       only those that can be right
 * @param notCertain    what the game file leaves open or says twice in different ways, in whole sentences
 */
@Builder
public record Treaty(Ref ref, Optional<List<Piece>> text, boolean signedByBoth, Optional<Integer> turns, Optional<Integer> truce,
                     Price toPropose, Optional<Price> toCancel, List<Condition> conditions, List<Condition> instead, boolean eitherWay,
                     List<String> notIn, List<Ref> ends, List<EffectLine> effects, List<String> notCertain) {

    /**
     * {@code base} and {@code perOpinion} for each point of your public opinion about the other empire. {@code lowest} and {@code highest} are
     * the two ends of that.
     *
     * @param most    after all changes it is never higher
     * @param changes what is not in the numbers yet, such as the Tidefalls
     */
    public record Price(Ref paidIn, BigDecimal base, BigDecimal perOpinion, BigDecimal lowest, BigDecimal highest, Optional<BigDecimal> most,
                        List<Change> changes) {}

    /**
     * @param text     a whole phrase, such as "twice as much at night"
     * @param factions that begin with the trait it asks for
     */
    public record Change(String text, List<Ref> factions) {}

    /**
     * @param thing          that it asks for, where that has a page
     * @param mustNot        it must not hold
     * @param factions       that begin with it
     * @param givenBy        what gives it to others
     * @param belowOpinion   where the public opinion that it speaks of ends
     * @param amountNotKnown it asks for an amount that the game file does not say
     */
    public record Condition(String text, Side side, Optional<Ref> thing, boolean mustNot, List<Ref> factions, List<Giver> givenBy,
                            Optional<Integer> belowOpinion, boolean amountNotKnown) {}

    public record Giver(Ref ref, Optional<Integer> era, List<Ref> factions) {}

    public enum Side {
        BOTH, OTHER, PROPOSER;

        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
