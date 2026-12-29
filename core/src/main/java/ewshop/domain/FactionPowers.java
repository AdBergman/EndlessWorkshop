package ewshop.domain;

import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Stream;

/**
 * Who has each power of a faction: whoever starts with it, has the trait that gives it or can research it. The game has several records of one
 * power, and some have one for each faction.
 */
public final class FactionPowers {
    private FactionPowers() {}

    /** By the power, by name. Without those of which the file does not say whose they are. */
    public static Map<Ref, List<Ref>> of(GameData game) {
        Map<Ref, List<Ref>> onlyFor = game.technologies().technologies().stream().collect(toUnmodifiableMap(Technology::ref, Technology::onlyFor));
        Map<Ref, Set<Ref>> holders = new HashMap<>();
        List<Relation> relations = game.codex().relations();
        relations.stream().filter(one -> one.way() == Way.HAS && one.by().kind() == Kind.MAJOR_FACTION).forEach(one -> add(holders, one.of(), one.by()));

        Map<Ref, Set<Ref>> found = new HashMap<>();
        relations.stream().filter(one -> one.way() == Way.GIVES && one.of().kind() == Kind.FACTION_ACTION).forEach(one -> {
            Ref by = one.by();
            Stream<Ref> factions = switch (by.kind()) {
                case MAJOR_FACTION -> Stream.of(by);
                case TECHNOLOGY -> onlyFor.getOrDefault(by, List.of()).stream();
                case TRAIT -> Stream.concat(holders.getOrDefault(by, Set.of()).stream(), game.things().find(by.key()).flatMap(Thing::faction).stream());
                default -> Stream.of();
            };
            factions.forEach(faction -> add(found, idOf(one.of(), game), faction));
        });
        game.majorFactions().forEach(faction -> faction.actions().forEach(action -> add(found, idOf(action.ref(), game), faction.ref())));

        return game.things().byKey().values().stream().map(Thing::ref).filter(ref -> found.containsKey(idOf(ref, game)))
                .collect(toUnmodifiableMap(ref -> ref, ref -> List.copyOf(found.get(idOf(ref, game)))));
    }

    /** The record that stands for all of the same action. */
    private static Ref idOf(Ref action, GameData game) {
        return game.codex().sameAction().getOrDefault(action, action);
    }

    private static void add(Map<Ref, Set<Ref>> all, Ref thing, Ref faction) {
        all.computeIfAbsent(thing, _ -> new TreeSet<>(Ref.BY_NAME)).add(faction);
    }
}
