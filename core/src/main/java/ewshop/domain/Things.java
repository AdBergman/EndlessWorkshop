package ewshop.domain;

import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.domain.codex.Status;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;

/** Everything that has a page, by its key. No two things of the game share one; if that ever changes, the first keeps it. */
public record Things(Map<String, Thing> byKey) {

    public static Things of(List<Thing> things) {
        return new Things(things.stream().collect(toUnmodifiableMap(thing -> thing.ref().key(), Function.identity(), (first, _) -> first)));
    }

    /** @param owners by the key of the thing. What a thing says itself counts more */
    Things ownedBy(Map<String, Ref> owners) {
        return of(byKey.values().stream().map(thing ->
                thing.withFaction(thing.faction().or(() -> Optional.ofNullable(owners.get(thing.ref().key()))))).toList());
    }

    /** They keep their page, so that old links open, and are left out of lists and the search. */
    Things withoutInLists(Set<Ref> outOfReach) {
        return of(byKey.values().stream().map(thing -> outOfReach.contains(thing.ref()) ? thing.withListed(false) : thing).toList());
    }

    Things inPlainWords(Map<Ref, Status> statuses) {
        return of(byKey.values().stream().map(thing -> statuses.containsKey(thing.ref())
                ? PlainLines.ofStatus(thing, statuses.get(thing.ref())) : PlainLines.of(thing)).toList());
    }

    /** The factions a player can choose, by name. */
    public List<Ref> majorFactions() {
        return byKey.values().stream().filter(Thing::listed).map(Thing::ref).filter(ref -> ref.kind() == Kind.MAJOR_FACTION)
                .sorted(Ref.BY_NAME).toList();
    }

    /** What these links lead to, each once, by name. */
    public List<Thing> behind(Stream<Ref> links) {
        return links.distinct().sorted(Ref.BY_NAME).flatMap(link -> find(link.key()).stream()).toList();
    }

    public Optional<Thing> find(String key) {
        return Optional.ofNullable(byKey.get(key));
    }
}
