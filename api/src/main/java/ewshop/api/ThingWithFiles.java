package ewshop.api;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;

/**
 * A thing of an answer as it is, and whether the files of the game have more about it.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. A page offers that only where there is something
 */
record ThingWithFiles<T>(@JsonUnwrapped T thing, Optional<InTheFiles.Has> inFiles) {
    static <T> ThingWithFiles<T> of(T thing, Ref ref, Codex codex) {
        return new ThingWithFiles<>(thing, codex.has(ref));
    }

    static <T> List<ThingWithFiles<T>> all(List<T> things, Function<T, Ref> ref, Codex codex) {
        return things.stream().map(thing -> of(thing, ref.apply(thing), codex)).toList();
    }
}
