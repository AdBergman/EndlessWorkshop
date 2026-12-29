package ewshop.application.search;

import ewshop.domain.CamelCase;
import java.util.Optional;

/**
 * Where in a quest or an event the words stand.
 *
 * @param answer counted from 0; empty when it is not about one of them
 * @param task   of this answer, counted from 0
 * @param line   the whole sentence; empty for the name of the quest or of its faction
 */
public record Spot(Part in, Optional<Integer> answer, Optional<Integer> task, Optional<String> line) {

    /** The best first. A name and a button are equally good. */
    public enum Part {
        NAME, ANSWER, FACTION, TASK, REWARD, STORY, TALK;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    static Spot of(Part whole) {
        return new Spot(whole, Optional.empty(), Optional.empty(), Optional.empty());
    }

    Spot with(String line) {
        return new Spot(in, answer, task, Optional.of(line));
    }

    Spot in(Part other) {
        return new Spot(other, answer, task, line);
    }
}
