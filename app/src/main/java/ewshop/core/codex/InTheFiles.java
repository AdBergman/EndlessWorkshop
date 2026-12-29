package ewshop.core.codex;

import ewshop.core.CamelCase;
import ewshop.core.codex.Entry.Asking;
import java.util.List;
import java.util.Optional;

/**
 * What somebody who makes mods asks besides: about one thing, and only when he asks.
 *
 * @param values     the numbers that the words for a player say in another way
 * @param askedForBy as in an {@link Entry}. Not here where the entry says it
 */
public record InTheFiles(Optional<List<FileValue>> values, Optional<List<Asking>> askedForBy) {

    /** What there is about a thing. Its page says it before somebody opens this. */
    public enum Has {
        /** What asks for it can stand beside them. */
        VALUES,
        ONLY_ASKED_FOR;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
