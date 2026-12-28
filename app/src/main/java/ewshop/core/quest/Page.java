package ewshop.core.quest;

import ewshop.core.CamelCase;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;

/**
 * One page of a talk.
 *
 * @param text      a gap stands where only the running game knows the word
 * @param onlyFor   only those who play one of these factions see it
 * @param notFor    those who play one of these do not
 * @param onlyIf    what else must hold
 * @param insteadOf the pages of the same talk, counted from 0, of which only one is seen
 */
public record Page(Speaker by, List<Piece> text, List<Ref> onlyFor, List<Ref> notFor, Optional<String> onlyIf, List<Integer> insteadOf) {

    /** For a page that stands without its talk: the numbers of others would say nothing. */
    public Page byItself() {
        return new Page(by, text, onlyFor, notFor, onlyIf, List.of());
    }

    /** @param name empty where it depends on the game that is played */
    public record Speaker(Role role, Optional<String> name) {}

    public enum Role {
        NARRATOR,
        /** The player's own. */
        LEADER,
        /** The leader of another empire. */
        OTHER_LEADER,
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
