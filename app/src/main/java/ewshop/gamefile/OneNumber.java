package ewshop.gamefile;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** Where a page shows one number for several things, they must agree. */
final class OneNumber {
    private OneNumber() {}

    static <T> Optional<T> of(Stream<T> found) {
        List<T> different = found.distinct().toList();
        if (different.size() > 1) {
            throw new IllegalStateException("has more than one number where the page shows one: " + different);
        }
        return different.stream().findFirst();
    }
}
