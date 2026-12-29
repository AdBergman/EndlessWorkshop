package ewshop.application.old;

import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * What an address of the old encyclopedia meant.
 *
 * @param key   of that time
 * @param today the key of what a visitor finds there now, where the old key does not tell it
 */
public record OldAddress(String key, Optional<String> today) {

    /** One whose key says enough. */
    public OldAddress(String key) {
        this(key, Optional.empty());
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

    /** "Old_Key" or "Old_Key | now: Key". */
    private static OldAddress read(String saved) {
        String[] parts = saved.strip().split(" \\| now: ");
        return parts.length == 1 ? new OldAddress(parts[0]) : new OldAddress(parts[0], Optional.of(parts[1]));
    }
}
