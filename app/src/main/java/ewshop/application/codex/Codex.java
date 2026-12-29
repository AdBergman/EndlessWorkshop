package ewshop.application.codex;

import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.application.codex.Entry.Cause;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Everything that can be looked up, by its key. */
public final class Codex {
    private final Map<String, Entry> entries;
    private final Map<String, InTheFiles> inTheFiles;

    private Codex(Map<String, Entry> entries, Map<String, InTheFiles> inTheFiles) {
        this.entries = entries;
        this.inTheFiles = inTheFiles;
    }

    public static Codex of(GameData game) {
        var writer = new EntryWriter(game);
        Map<String, Thing> things = game.things().byKey();
        return new Codex(things.entrySet().stream().collect(toUnmodifiableMap(Map.Entry::getKey, thing -> writer.write(thing.getValue()))),
                things.entrySet().stream().flatMap(thing -> writer.inTheFiles(thing.getValue().ref()).stream().map(files -> Map.entry(thing.getKey(), files)))
                        .collect(toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue)));
    }

    /** What gives a status, also after an answer. */
    public List<Ref> broughtBy(Ref status) {
        return find(status.key()).flatMap(Entry::broughtBy).stream().flatMap(List::stream).map(Cause::by).distinct().toList();
    }

    public Optional<Entry> find(String key) {
        return Optional.ofNullable(entries.get(key));
    }

    /** Empty also for a thing about which the files say nothing more. */
    public Optional<InTheFiles> inTheFiles(String key) {
        return Optional.ofNullable(inTheFiles.get(key));
    }

    public Optional<InTheFiles.Has> has(Ref thing) {
        return inTheFiles(thing.key()).map(files -> files.values().isPresent() ? InTheFiles.Has.VALUES : InTheFiles.Has.ONLY_ASKED_FOR);
    }
}
