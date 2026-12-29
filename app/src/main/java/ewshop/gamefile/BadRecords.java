package ewshop.gamefile;

import ewshop.domain.Completeness;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Supplier;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Bad data does not take the site down: what cannot be read is left out, logged and counted. */
final class BadRecords {
    private static final Logger LOG = LoggerFactory.getLogger(BadRecords.class);

    private final List<String> leftOut = new ArrayList<>();
    private final Set<String> paths = new HashSet<>();
    private int reading;

    /**
     * @param part what is read of the record, for the log
     * @return empty when reading fails, when the result has a null where its record does not allow one, or when another part was bad:
     *         half a record would look like one that has nothing more to say
     */
    <T> Optional<T> leaveOutIfBad(String path, String part, Supplier<T> reading) {
        if (paths.contains(path)) {
            return Optional.empty();
        }
        this.reading++;
        try {
            T value = reading.get();
            List<String> missing = Completeness.missingIn(value);
            if (missing.isEmpty()) {
                return Optional.of(value);
            }
            leaveOut(path, part + " has no " + missing);
        } catch (RuntimeException e) {
            leaveOut(path, part + ": " + e);
        } finally {
            this.reading--;
        }
        return Optional.empty();
    }

    /** For a row of the file. Without the row, what {@link #leaveOutIfBad} reads would look complete, so all of that is left out. */
    void leaveOutRow(String why) {
        if (reading > 0) {
            throw new IllegalStateException(why);
        }
        report(why);
    }

    /** For what takes more than one record away. */
    void report(String what) {
        if (!leftOut.contains(what)) {
            leftOut.add(what);
            LOG.error(what);
        }
    }

    /** For what a single record may lack. If none has it, Atelier has probably renamed it, and nothing else would tell. */
    void reportIfNone(String what, Stream<?> found) {
        if (found.findAny().isEmpty()) {
            report("The game data file has no " + what + ". Has Atelier renamed it?");
        }
    }

    /** The same for every part that one of these records may lack. */
    void reportWhatNoneHas(String records, Stream<?> all) {
        Completeness.neverThere(all.toList()).forEach(part -> report("In the game data file no " + records + " has the part " + part
                + ". Has Atelier renamed it?"));
    }

    private void leaveOut(String path, String why) {
        paths.add(path);
        leftOut.add(path + ", " + why);
        LOG.warn("Left out {}, {}", path, why);
    }

    List<String> all() {
        return List.copyOf(leftOut);
    }
}
