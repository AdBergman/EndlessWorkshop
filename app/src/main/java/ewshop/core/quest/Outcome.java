package ewshop.core.quest;

import ewshop.core.CamelCase;
import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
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
 * @param noUseFor the factions to which it is worth nothing, such as Food for who never eats; empty for nearly everything
 * @param where    whom or what it reaches, in words; empty for the whole empire. An army only appears there: the sort says whose it is
 * @param turns    until it ends
 * @param forGood  it never ends
 * @param gain     true for a gain, false for a loss; empty where the file does not tell
 * @param mixed    the lines of a status are good and bad: then {@code gain} is only about the status as a whole
 * @param does     the first lines of what the thing does
 * @param moreLines how many there are after those
 * @param text     what the game says about it, where it has no such lines
 * @param opens    what a trait opens or gives, as far as no other outcome of the answer names it
 * @param counts   the way to win that a trait stands for
 * @param onlyIf   what must hold, so that it comes
 * @param atStart  it comes when the task begins, not at its end
 */
@Builder(toBuilder = true)
public record Outcome(Sort sort, List<Ref> things, List<String> names, boolean oneOf, Optional<Amount> amount, Optional<Amount> level,
                      int more, Optional<List<Ref>> noUseFor, Optional<String> where, Optional<Integer> turns, boolean forGood,
                      Optional<Boolean> gain, boolean mixed,
                      List<EffectLine> does, int moreLines, Optional<List<Piece>> text, List<Ref> opens, Optional<Ref> counts,
                      Optional<OnlyIf> onlyIf, boolean atStart) {

    /**
     * @param factions the same condition as factions: only they, or, with {@code not}, all others. Empty when it is about something else, or
     *                 about more than that
     * @param had      it asks for something that this very answer gives: true when the empire must have it already, false when it must not
     */
    public record OnlyIf(String text, boolean not, List<Ref> factions, Optional<Boolean> had) {}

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
        /** It comes for a fight against the player. */
        ENEMY_ARMY,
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
