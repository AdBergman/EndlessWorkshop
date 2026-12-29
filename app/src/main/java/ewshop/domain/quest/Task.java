package ewshop.domain.quest;

import ewshop.domain.CamelCase;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * What the player has to do.
 *
 * @param objective what counts, in the words of the game's own window; null when the file does not say it
 * @param atOnce    there is nothing to do: the quest goes on by itself, as soon as {@code when} holds
 * @param numbers   the same task with a higher number for those who have more already, the lowest first; empty when there is only one number
 * @param story     what the game's story says about it. Where it names what only the running game knows, there is a gap
 * @param action    that it asks for
 * @param price     what has to be brought or paid
 * @param when      the game picks this task only so, and it is about the player: "with a Hero", "if Digs is researched". One of them is enough
 * @param needs     the same where {@code when} is empty, about places and others. Both empty: it can always come
 * @param mostOften where it is possible, the game draws it at least twice as often as any other. How often it is, nobody can say
 * @param territory what the Territory is like that the game marks for it, behind "The Territory is"; empty where it is about none
 * @param instead   when it is the way out: of what. Empty also for a way out where a note of the game to itself decides
 * @param last      nothing comes after it. In a story: this is an end
 * @param leadsTo   empty also when the file leads to something without a page
 * @param ifItFails what comes then; empty when the file names nothing, or when the task cannot fail
 * @param failsWhen what makes it fail, where the file says it
 * @param slip      it gives a trait only to those who have it already, so nobody gets it: a slip of the game, as it seems
 * @param gives     empty when all tasks of the answer give the same
 */
@Builder(toBuilder = true)
public record Task(@Nullable List<Piece> objective, boolean atOnce, List<Rung> numbers, Optional<List<Piece>> story, Optional<Ref> action,
                   List<Price> price, List<String> when, List<String> needs, boolean mostOften, Optional<String> territory,
                   Optional<Instead> instead, boolean last, Optional<Stop> leadsTo, Optional<Stop> ifItFails, List<String> failsWhen,
                   boolean slip, Optional<Outcomes> gives) {

    /** @param turns that it has to hold; empty when once is enough */
    public record Rung(int number, Optional<Integer> turns) {}

    /** @param what empty when the file does not name it, such as a unit that the game picks */
    public record Price(What what, Optional<Ref> of, Optional<Amount> amount) {}

    public enum What {
        MONEY,
        INFLUENCE,
        RESOURCE,
        UNITS,
        HERO,
        EQUIPMENT;

        /** The word for it in answers and in the export. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    public enum Instead {
        /** The game found no place on the map for the others. */
        NO_PLACE,
        /** What the others ask for does not hold. Their conditions say it. */
        OTHERWISE;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
