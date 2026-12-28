package ewshop.core;

import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * What an address of the old encyclopedia meant.
 *
 * @param key  of that time
 * @param lost only for what has no page any more and had a real name. The old site made up the names of most of the others from their keys
 */
public record OldAddress(String key, Optional<Lost> lost) {
    private static final String NOBODY_CAN_GET_IT = "gone: ";
    private static final String STILL_IN_THE_GAME = "no page: ";

    /** @param stillInTheGame the game still has the name, for somebody in a quest or a dungeon for example */
    public record Lost(String name, boolean stillInTheGame) {}

    /** All of them, by what stands behind {@code /encyclopedia/}. */
    public static Map<String, OldAddress> all() {
        return SavedList.read("old-encyclopedia-addresses.properties").entrySet().stream()
                .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, saved -> read(saved.getValue())));
    }

    private static OldAddress read(String saved) {
        String[] parts = saved.split(" \\| ", 2);
        return new OldAddress(parts[0].strip(), parts.length == 1 ? Optional.empty() : Optional.of(lost(parts[1])));
    }

    private static Lost lost(String mark) {
        boolean stillInTheGame = mark.startsWith(STILL_IN_THE_GAME);
        return new Lost(mark.substring((stillInTheGame ? STILL_IN_THE_GAME : NOBODY_CAN_GET_IT).length()), stillInTheGame);
    }
}
