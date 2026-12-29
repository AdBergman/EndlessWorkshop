package ewshop.domain.quest;

import ewshop.domain.CamelCase;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.Builder;

/**
 * One thing that an answer brings.
 *
 * @param things   what it is about. The units of an army stand there as often as they are in it
 * @param names    of what has no page. Without a name and without things, the file has no word for it
 * @param oneOf    only one of the things, by chance
 * @param level    of a Hero who joins, or of those who come with an army
 * @param more     units of the army that the game picks itself
 * @param noUseFor the factions for which it changes nothing, good or bad: Food for who never eats, a Technology that is closed to them
 * @param wornOnlyBy the one class of Heroes that can wear an item, by the key of the item; empty when every Hero can
 * @param where    whom or what it reaches, in words; empty for the whole empire. An army only appears there: the sort says whose it is
 * @param turns    until it ends
 * @param forGood  it never ends
 * @param gain     true for a gain, false for a loss; empty where the file does not tell, as for an army that only appears
 * @param mixed    some lines are good and some are bad: then {@code gain} is only about the thing as a whole
 * @param does     what the thing does: everything if it has no page, otherwise the first lines and every loss
 * @param moreLines how many lines are left out
 * @param text     what the game says about it, where it has no such lines
 * @param opens    what a trait opens or gives, as far as no other outcome of the answer names it
 * @param counts   the way to win that a trait stands for
 * @param onlyIf   what must hold, so that it comes
 * @param atStart  it comes when the task begins, not at its end
 */
@Builder(toBuilder = true)
public record Outcome(Sort sort, List<Ref> things, List<String> names, boolean oneOf, Optional<Amount> amount, Optional<Amount> level,
                      int more, Optional<List<Ref>> noUseFor, Optional<Map<String, String>> wornOnlyBy, Optional<String> where,
                      Optional<Integer> turns, boolean forGood, Optional<Boolean> gain, boolean mixed,
                      List<EffectLine> does, int moreLines, Optional<List<Piece>> text, List<Ref> opens, Optional<Ref> counts,
                      Optional<OnlyIf> onlyIf, boolean atStart) {

    /** The other one comes exactly when this one does not, and brings the same. */
    public boolean isTheSameOtherwise(Outcome other) {
        return onlyIf.isPresent() && other.onlyIf.isPresent() && onlyIf.get().isTheOppositeOf(other.onlyIf.get()) && always().equals(other.always());
    }

    public Outcome always() {
        return toBuilder().onlyIf(Optional.empty()).build();
    }

    /**
     * @param text     empty where it asks for something without a name: then only {@code had} says something
     * @param factions the same condition as factions: only they, or, with {@code not}, all others. Empty when it is about something else, or
     *                 about more than that
     * @param had      it asks for something that this very answer gives: true when the empire must have it already, false when it must not
     */
    public record OnlyIf(Optional<String> text, boolean not, List<Ref> factions, Optional<Boolean> had) {

        private boolean isTheOppositeOf(OnlyIf other) {
            return !factions.isEmpty() && factions.equals(other.factions) && not != other.not;
        }
    }

    /** The page has the words for these. */
    public enum Sort {
        /** Dust, Influence, Science, Food or a resource. */
        AMOUNT,
        POPULATION,
        STATUS,
        STATUS_ENDS,
        TRAIT,
        /** Something for the whole empire that has no name of its own, only lines. */
        EMPIRE_EFFECT,
        PRICE_CHANGE,
        EQUIPMENT,
        TECHNOLOGY,
        /** Something that can be built or done from now on. */
        UNLOCK,
        COUNCIL_SEAT,
        STANCE,
        LEADER,
        PACIFICATION,
        ARMY,
        /** The game sends it against the player. */
        ENEMY_ARMY,
        /** An army appears that is not the player's. Whether it attacks, the file does not say. */
        OTHER_ARMY,
        /** A unit of a minor faction joins an army. */
        UNIT_JOINS,
        UNIT_DIES,
        UNIT_ABILITY,
        UNIT_ABILITY_ENDS,
        HERO_JOINS,
        HERO_LEVEL,
        HERO_TRAIT,
        EXPERIENCE,
        HEALTH,
        NOTABLE_JOINS,
        NOTABLE_LOST,
        COUNCILOR_LOST,
        SETTLEMENT,
        VISION,
        TILE_STERILE;

        private final String word = CamelCase.of(this);

        /** The word for it in answers. */
        @Override
        public String toString() {
            return word;
        }
    }
}
