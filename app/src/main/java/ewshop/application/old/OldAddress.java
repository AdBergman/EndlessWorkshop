package ewshop.application.old;

import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * What an address of the old encyclopedia meant.
 *
 * @param key   of that time
 * @param today the key of what a visitor finds there now, where neither the old key nor the name tells it
 * @param lost  only for what has no page any more and had a real name. The old site made up the names of most of the others from their keys
 */
public record OldAddress(String key, Optional<String> today, Optional<Lost> lost) {
    private static final String NOW = "now";

    /** @param goal the key of the best thing to read instead */
    public record Lost(String name, Why why, Optional<String> goal) {}

    /** What the game file says about it today. */
    public enum Why {
        /** The game hides it, and no way to get it is known. */
        HIDDEN("hidden"),
        IN_A_QUEST("in a quest"),
        /** An enemy there. */
        IN_FORTRESSES("in Fortresses"),
        STILL_IN_THE_GAME("in the game");

        private final String mark;

        Why(String mark) {
            this.mark = mark;
        }

        private static Why of(String mark) {
            for (Why why : values()) {
                if (why.mark.equals(mark)) {
                    return why;
                }
            }
            throw new IllegalArgumentException(mark);
        }
    }

    /** One whose key says enough. */
    public OldAddress(String key) {
        this(key, Optional.empty(), Optional.empty());
    }

    /** All of them, by what stands behind {@code /encyclopedia/}. */
    public static Map<String, OldAddress> all() {
        return SavedList.read("old-encyclopedia-addresses.properties").entrySet().stream()
                .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, saved -> read(saved.getValue())));
    }

    /** What the old Codex called the keys that had no address in the encyclopedia, where the key does not say it. By key. */
    public static Map<String, String> namesOfOthers() {
        return SavedList.read("old-codex-names.properties");
    }

    /** "Old_Key", "Old_Key | now: Key" or "Old_Key | why: Name | Key of the goal". */
    private static OldAddress read(String saved) {
        String[] parts = saved.strip().split(" \\| ");
        if (parts.length == 1) {
            return new OldAddress(parts[0]);
        }
        String[] mark = parts[1].split(": ", 2);
        if (mark[0].equals(NOW)) {
            return new OldAddress(parts[0], Optional.of(mark[1]), Optional.empty());
        }
        Optional<String> goal = parts.length == 3 ? Optional.of(parts[2]) : Optional.empty();
        return new OldAddress(parts[0], Optional.empty(), Optional.of(new Lost(mark[1], Why.of(mark[0]), goal)));
    }
}
