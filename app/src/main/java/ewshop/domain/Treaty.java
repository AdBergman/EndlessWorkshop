package ewshop.domain;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.Builder;

/**
 * What an empire can agree on with another one, or declare to it. "You" is the empire that proposes it.
 *
 * @param alsoCalled    a sentence with the name that some of the game's texts have for it
 * @param signedByBoth  the other one has to agree. Without it, it is a declaration
 * @param turns         until it ends by itself; empty when it does not
 * @param turnsNotKnown the game file says two things about how long it lasts: so many turns, and only a moment
 * @param truce         it ends a war, and the truce after that has so many turns
 * @param toPropose     what it costs
 * @param toRevoke      empty when nobody can revoke it
 * @param conditions    what must hold first
 * @param instead       any of them lets you do without the conditions
 * @param eitherWay     what the conditions ask of the two empires can also be the other way round
 * @param notIn         the relations between the two empires that forbid it, such as War
 * @param ends          the treaties that it takes the place of
 * @param effects       only those that can be right
 * @param opinions      what it does to public opinion
 * @param tribute       what the empire that surrenders pays with it
 * @param notCertain    what the game file leaves open or says twice in different ways, in whole sentences
 */
@Builder
public record Treaty(Ref ref, Optional<List<Piece>> text, Optional<String> alsoCalled, boolean signedByBoth, Optional<Integer> turns,
                     boolean turnsNotKnown, Optional<Integer> truce, Price toPropose, Optional<Price> toRevoke, List<Condition> conditions, List<Condition> instead,
                     boolean eitherWay, List<String> notIn, List<Ref> ends, List<EffectLine> effects, List<OpinionChange> opinions,
                     Optional<Tribute> tribute, List<String> notCertain) {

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

    /**
     * @param revoked it comes when somebody revokes the treaty, not when it begins
     * @param from    1, or how many of them there must have been of late for this change instead of a smaller one
     */
    public record OpinionChange(Whose whose, boolean revoked, int from, int change, int turns) {}

    /**
     * {@code perPoint} for each point between the two war scores, all of it times the Tidefalls so far.
     *
     * @param tidefallsPlus that are added to those so far
     */
    public record Tribute(Ref paidIn, BigDecimal base, BigDecimal perPoint, int tidefallsPlus, BigDecimal most) {}

    /**
     * Something that makes treaties cheaper.
     *
     * @param percent 100: they are free
     * @param turns   that it lasts, if not for ever
     * @param only    the treaties that it is for; an empty list means all of them
     */
    public record Discount(Ref from, int percent, Optional<Integer> turns, List<Ref> only) {}

    public record Giver(Ref ref, Optional<Integer> era, List<Ref> factions) {}

    /** The public opinion that changes. */
    public enum Whose {
        /** What each of the two empires thinks of the other one. */
        BOTH,
        /** What every other empire thinks of you. */
        OTHERS,
        /** What the other empire thinks of you. */
        THEIRS;

        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }

    public enum Side {
        BOTH, OTHER, PROPOSER;

        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
