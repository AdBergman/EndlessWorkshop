package ewshop.domain.quest;

import ewshop.domain.CamelCase;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;

/**
 * One page of a talk.
 *
 * @param text      a gap stands where only the running game knows the word
 * @param onlyFor   only those who play one of these factions see it
 * @param notFor    those who play one of these do not
 * @param onlyWith  only when somebody in the same game plays this
 * @param onlyIf    what else must hold
 * @param insteadOf the pages of the same talk, counted from 0, of which only one is seen
 */
public record Page(Speaker by, List<Piece> text, List<Ref> onlyFor, List<Ref> notFor, List<InTheSameGame> onlyWith, Optional<OnlyIf> onlyIf,
                   List<Integer> insteadOf) {

    /** For a page that stands without its talk: the numbers of others would say nothing. */
    public Page byItself() {
        return new Page(by, text, onlyFor, notFor, onlyWith, onlyIf, List.of());
    }

    /** @param other the player's own empire does not count */
    public record InTheSameGame(Ref faction, boolean other) {}

    /**
     * @param text what the game has words for: "after the first Tidefall". It can ask for more, and when this is empty nobody can say what it
     *             waits for
     */
    public record OnlyIf(Optional<String> text) {}

    /** @param name empty where it depends on the game that is played */
    public record Speaker(Role role, Optional<String> name) {}

    public enum Role {
        NARRATOR,
        /** The one whom the player plays. */
        LEADER,
        /** Speaks to the player for the own faction. */
        ADVISOR,
        MINOR_FACTION,
        HERO,
        STARTING_HERO,
        NOTABLE,
        COUNCILOR,
        /** Somebody with a name. */
        PERSON;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
