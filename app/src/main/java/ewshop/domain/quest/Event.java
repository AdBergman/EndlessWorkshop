package ewshop.domain.quest;

import ewshop.domain.CamelCase;
import ewshop.domain.Ref;
import ewshop.domain.quest.Quest.Wait;
import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * A window that opens by itself, tells something and asks for an answer. The game draws one of those that can come.
 *
 * @param moment    that lets it come
 * @param onlyFor   who can get it; empty when it does not depend on whom somebody plays
 * @param notFor    who can never get it
 * @param broughtBy only who plays one of these can bring the moment about. The others in the same game then get the event, too
 * @param comes     what else must hold
 * @param once      in a game, for each empire. The others come again when all of their kind have come
 * @param question  what is said when the buttons appear
 * @param nobodys   answers that the game never offers, because the event does not come to those whom they are for
 * @param after     what is said after each answer, in the order of the answers
 */
@Builder
public record Event(Ref ref, Moment moment, List<Ref> onlyFor, List<Ref> notFor, List<Ref> broughtBy, Optional<Wait> comes, boolean once,
                    List<Page> question, List<Choice> answers, List<Nobodys> nobodys, List<Page> opening, List<List<Page>> after) {

    /** An answer that nobody gets. */
    public record Nobodys(String word, List<Ref> onlyFor) {}

    /** The page has the words for these. */
    public enum Moment {
        TURN_BEGINS,
        /** The army of the player takes one. */
        CURIOSITY,
        /** The Influence of a Doomwraith on a settlement of the player is full. */
        DOOMWRAITH,
        /** The player finds one. */
        NATURAL_WONDER,
        MONSOON,
        /** One was a short time ago. */
        TIDEFALL,
        WAR,
        /** An action of a faction calls for the Council. */
        COUNCIL,
        /** What the player does, or what somebody does to him: the conditions say it. */
        RAZING_BEGINS,
        RAZED,
        FRIEND_KILLED,
        PARTNER_KILLED,
        /** Against another empire. */
        BATTLE_WON;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * The game leaves an answer out when its conditions do not hold.
     *
     * @param word    on the button
     * @param says    the sentence below the word
     * @param when    what must hold: "with at least 5 Titanium". What the event asks for already does not stand here again
     * @param onlyFor who can give it, if not all who get the event
     * @param lasting it gives something that stays
     * @param costs   something in it is a loss
     */
    public record Choice(String word, Optional<String> says, Optional<String> when, List<Ref> onlyFor, List<Ref> notFor, Outcomes gives,
                         boolean lasting, boolean costs) {

        /** A row has the word. The sentence is for those who open the event. */
        Choice inARow() {
            return new Choice(word, Optional.empty(), when, onlyFor, notFor, gives, lasting, costs);
        }
    }
}
