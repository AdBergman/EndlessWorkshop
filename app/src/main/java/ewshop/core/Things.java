package ewshop.core;

import static java.util.stream.Collectors.toUnmodifiableMap;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;

/** Everything that has a page, by its key. No two things of the game share one; if that ever changes, the first keeps it. */
public record Things(Map<String, Thing> byKey) {

    public static Things of(List<Thing> things) {
        return new Things(things.stream().collect(toUnmodifiableMap(thing -> thing.ref().key(), Function.identity(), (first, _) -> first)));
    }

    /** The factions a player can choose, by name. */
    public List<Ref> majorFactions() {
        return byKey.values().stream().filter(Thing::listed).map(Thing::ref).filter(ref -> ref.kind() == Kind.MAJOR_FACTION)
                .sorted(Ref.BY_NAME).toList();
    }

    public Optional<Thing> find(String key) {
        return Optional.ofNullable(byKey.get(key));
    }
}
