package ewshop.core;

import static java.util.stream.Collectors.toMap;

import ewshop.core.codex.Relation;
import ewshop.core.codex.Relation.Way;
import ewshop.core.quest.Event;
import ewshop.core.quest.Quest;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** The factions of things that do not say theirs: a trait, a skill or a quest belongs to the only one that can have it. */
final class Owners {
    private final Map<String, Set<Optional<Ref>>> holders = new HashMap<>();

    private Owners() {}

    /** By the key of the thing. */
    static Map<String, Ref> of(GameData game) {
        var owners = new Owners();
        game.codex().relations().stream().filter(one -> one.way() == Way.HAS && isAFactionOfAPlayer(one, game.things()))
                .forEach(one -> owners.add(one.of(), Optional.of(one.by())));
        game.majorFactions().forEach(faction -> faction.actions().forEach(action -> owners.add(action.ref(), Optional.of(faction.ref()))));
        game.heroes().trees().forEach(tree -> Stream.concat(Stream.of(tree.ref()), tree.levels().stream().flatMap(level -> level.skills().stream()))
                .forEach(one -> owners.add(one, tree.faction())));
        game.quests().quests().forEach(quest -> owners.add(quest.ref(), ownerOf(quest)));
        game.quests().events().forEach(event -> owners.add(event.ref(), ownerOf(event)));
        return owners.holders.entrySet().stream().flatMap(thing -> only(List.copyOf(thing.getValue())).flatMap(owner -> owner).stream()
                .map(owner -> Map.entry(thing.getKey(), owner))).collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private void add(Ref thing, Optional<Ref> holder) {
        holders.computeIfAbsent(thing.key(), _ -> new HashSet<>()).add(holder);
    }

    private static boolean isAFactionOfAPlayer(Relation relation, Things things) {
        Ref by = relation.by();
        return (by.kind() == Kind.MAJOR_FACTION || by.kind() == Kind.MINOR_FACTION) && things.find(by.key()).filter(Thing::listed).isPresent();
    }

    private static Optional<Ref> ownerOf(Quest quest) {
        return quest.minorFaction().or(() -> quest.factions() == null || quest.customFaction() ? Optional.empty() : only(quest.factions()));
    }

    private static Optional<Ref> ownerOf(Event event) {
        return only(event.onlyFor());
    }

    private static <T> Optional<T> only(List<T> all) {
        return all.size() == 1 ? Optional.of(all.getFirst()) : Optional.empty();
    }
}
