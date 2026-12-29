package ewshop.domain;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;
import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MajorFaction.Power;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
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
        Map<Ref, Set<Ref>> found = new HashMap<>();
        given(game).forEach(one -> found.computeIfAbsent(one.power, _ -> new TreeSet<>(Ref.BY_NAME)).add(one.faction));
        return game.things().byKey().values().stream().map(Thing::ref).filter(ref -> found.containsKey(idOf(ref, game)))
                .collect(toUnmodifiableMap(ref -> ref, ref -> List.copyOf(found.get(idOf(ref, game)))));
    }

    /** Each faction with those that are not among its actions. */
    static List<MajorFaction> onTheirPages(GameData game) {
        Map<Ref, List<Given>> given = given(game).collect(groupingBy(Given::faction));
        return game.majorFactions().stream().map(faction -> {
            Set<Ref> there = faction.actions().stream().map(action -> idOf(action.ref(), game)).collect(toSet());
            Map<Ref, List<Given>> others = given.getOrDefault(faction.ref(), List.of()).stream().filter(one -> !there.contains(one.power))
                    .collect(groupingBy(Given::power));
            return faction.withOtherPowers(others.entrySet().stream().flatMap(one -> power(one.getKey(), one.getValue(), game).stream())
                    .sorted(comparing(Power::ref, Ref.BY_NAME)).toList());
        }).toList();
    }

    private static Optional<Power> power(Ref id, List<Given> given, GameData game) {
        Map<String, Ref> from = new TreeMap<>();
        given.stream().map(Given::by).filter(by -> by.kind() != Kind.MAJOR_FACTION && game.things().find(by.key()).filter(Thing::listed).isPresent())
                .forEach(by -> from.putIfAbsent(by.name(), by));
        return game.things().byKey().values().stream().filter(thing -> thing.listed() && idOf(thing.ref(), game).equals(id))
                .min(comparing((Thing thing) -> thing.text().isEmpty()).thenComparing(thing -> thing.ref().key()))
                .map(thing -> new Power(thing.ref(), thing.text(), List.copyOf(from.values())));
    }

    private static Stream<Given> given(GameData game) {
        Map<Ref, List<Ref>> onlyFor = game.technologies().technologies().stream().collect(toUnmodifiableMap(Technology::ref, Technology::onlyFor));
        List<Relation> relations = game.codex().relations();
        Map<Ref, List<Ref>> holders = relations.stream().filter(one -> one.way() == Way.HAS && one.by().kind() == Kind.MAJOR_FACTION)
                .collect(groupingBy(Relation::of, mapping(Relation::by, toList())));
        Stream<Given> unlocked = relations.stream().filter(one -> one.way() == Way.GIVES && one.of().kind() == Kind.FACTION_ACTION).flatMap(one -> {
            Ref by = one.by();
            Stream<Ref> factions = switch (by.kind()) {
                case MAJOR_FACTION -> Stream.of(by);
                case TECHNOLOGY -> onlyFor.getOrDefault(by, List.of()).stream();
                case TRAIT -> Stream.concat(holders.getOrDefault(by, List.of()).stream(), game.things().find(by.key()).flatMap(Thing::faction).stream());
                default -> Stream.of();
            };
            return factions.map(faction -> new Given(idOf(one.of(), game), faction, by));
        });
        return Stream.concat(unlocked, game.majorFactions().stream()
                .flatMap(faction -> faction.actions().stream().map(action -> new Given(idOf(action.ref(), game), faction.ref(), faction.ref()))));
    }

    /** The record that stands for all of the same action. */
    private static Ref idOf(Ref action, GameData game) {
        return game.codex().sameAction().getOrDefault(action, action);
    }

    /** @param power the record that stands for all of the same */
    private record Given(Ref power, Ref faction, Ref by) {}
}
