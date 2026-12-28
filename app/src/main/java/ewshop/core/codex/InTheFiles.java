package ewshop.core.codex;

import ewshop.core.Ref;
import ewshop.core.codex.Entry.Asking;
import java.util.List;
import java.util.Optional;

/**
 * What somebody who makes mods asks besides: about one thing, and only when he asks.
 *
 * @param values     the numbers that the words for a player say in another way
 * @param askedForBy as in an {@link Entry}. Not here where the entry says it, and the same holds for the rest
 * @param notWith    what cannot be had or done with it
 */
public record InTheFiles(Optional<List<FileValue>> values, Optional<List<Asking>> askedForBy, Optional<List<Ref>> notWith) {}
