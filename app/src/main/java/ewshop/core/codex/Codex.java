package ewshop.core.codex;

import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.core.GameData;
import java.util.Map;
import java.util.Optional;

/** Everything that can be looked up, by its key. */
public final class Codex {
    private final Map<String, Entry> entries;

    private Codex(Map<String, Entry> entries) {
        this.entries = entries;
    }

    public static Codex of(GameData game) {
        var writer = new EntryWriter(game);
        return new Codex(game.things().byKey().entrySet().stream()
                .collect(toUnmodifiableMap(Map.Entry::getKey, thing -> writer.write(thing.getValue()))));
    }

    public Optional<Entry> find(String key) {
        return Optional.ofNullable(entries.get(key));
    }
}
