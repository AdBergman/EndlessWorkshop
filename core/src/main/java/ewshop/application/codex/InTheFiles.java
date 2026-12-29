package ewshop.application.codex;

import ewshop.application.codex.Entry.Asking;
import ewshop.domain.CamelCase;
import ewshop.domain.codex.FileValue;
import java.util.List;
import java.util.Optional;

/**
 * What somebody who makes mods asks besides: about one thing, and only when he asks.
 *
 * @param values     what it changes, as the file has it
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
