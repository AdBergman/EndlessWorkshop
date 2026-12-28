package ewshop.core.codex;

import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.core.GameData;
import ewshop.core.Ref;
import ewshop.core.codex.Entry.Cause;
import java.util.List;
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

    /** What gives a status, also after an answer. */
    public List<Ref> broughtBy(Ref status) {
        return find(status.key()).flatMap(Entry::broughtBy).stream().flatMap(List::stream).map(Cause::by).distinct().toList();
    }

    public Optional<Entry> find(String key) {
        return Optional.ofNullable(entries.get(key));
    }
}
