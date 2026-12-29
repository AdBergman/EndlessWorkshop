package ewshop.domain;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.codex.Consequences;
import ewshop.domain.codex.CouncilPeople;
import ewshop.domain.codex.CouncilPeople.RandomNotables;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.Population;
import ewshop.domain.quest.Event;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * The factions that can have something that does not say so itself: what a Councilor does, a status, a trait. The way goes back along who has it
 * and what gives it, until something says for whom it is: a building, a quest, an event, a hero or a faction.
 */
final class WhoCanHave {
    private final Set<Ref> everybody;
    /** What says it itself. */
    private final Map<Ref, Set<Ref>> known = new HashMap<>();
    /** Who has an effect in the Council and has no page. Others can have the same effect. */
    private final Map<Ref, Set<Ref>> inTheCouncil = new HashMap<>();
    private final Map<Ref, List<Ref>> givers;

    WhoCanHave(GameData game) {
        everybody = Set.copyOf(game.things().majorFactions());
        givers = Stream.concat(game.codex().relations().stream(), Consequences.of(game))
                .filter(one -> one.way() == Way.HAS || one.way() == Way.GIVES)
                .collect(groupingBy(Relation::of, mapping(Relation::by, toList())));
        Stream.concat(game.cities().improvements().stream(), game.cities().districts().stream().map(District::building))
                .forEach(building -> add(building.ref(), all(building.onlyFor())));
        game.things().byKey().values().stream().map(Thing::ref).filter(ref -> ref.kind() == Kind.MAJOR_FACTION)
                .forEach(faction -> add(faction, everybody.contains(faction) ? Set.of(faction) : Set.of()));
        game.majorFactions().forEach(this::addWhatIsOf);
        game.minorFactions().forEach(faction -> {
            add(faction.ref(), withAProtectorate(game));
            faction.populations().forEach(people -> add(people.ref(), all(faction.joining().populationFor())));
        });
        game.quests().quests().forEach(quest -> add(quest.ref(), quest.factions() == null ? everybody : Set.copyOf(quest.factions())));
        game.quests().events().forEach(event -> add(event.ref(), whoGets(event)));
        game.heroes().heroes().forEach(hero -> add(hero.ref(), whoGets(hero, game)));
        game.codex().council().forEach((effect, people) -> inTheCouncil.put(effect, whoGets(people)));
    }

    /**
     * @param among only these, where something else is known of it; an empty list means all of them
     * @return empty when nobody can have it; an empty list means that everybody can
     */
    Optional<List<Ref>> onlyFor(Ref thing, List<Ref> among) {
        List<Ref> can = of(thing, new HashSet<>(Set.of(thing))).stream().filter(all(among)::contains).sorted(Ref.BY_NAME).toList();
        return Optional.of(can.size() == everybody.size() ? List.<Ref>of() : can).filter(_ -> !can.isEmpty());
    }

    /** Otherwise nobody knows how to get it. */
    boolean isGiven(Ref thing) {
        return givers.containsKey(thing);
    }

    boolean isGivenOnlyBy(Kind kind, Ref thing) {
        return isGiven(thing) && givers.get(thing).stream().allMatch(giver -> giver.kind() == kind);
    }

    private Set<Ref> of(Ref thing, Set<Ref> seen) {
        if (known.containsKey(thing)) {
            return known.get(thing);
        }
        List<Ref> from = givers.getOrDefault(thing, List.of());
        if (from.isEmpty() && !inTheCouncil.containsKey(thing)) {
            return everybody;
        }
        Set<Ref> who = new HashSet<>(inTheCouncil.getOrDefault(thing, Set.of()));
        from.stream().filter(seen::add).forEach(giver -> who.addAll(of(giver, seen)));
        return who;
    }

    private void add(Ref thing, Set<Ref> who) {
        known.merge(thing, who, (some, others) -> Stream.of(some, others).flatMap(Set::stream).collect(toSet()));
    }

    private Set<Ref> all(Collection<Ref> onlyFor) {
        return onlyFor.isEmpty() ? everybody : Set.copyOf(onlyFor);
    }

    private void addWhatIsOf(MajorFaction faction) {
        faction.actions().forEach(action -> add(action.ref(), Set.of(faction.ref())));
        faction.populations().forEach(people -> add(people.ref(), whoLivesWith(people, faction.ref())));
    }

    /** Its people stay in a City that another faction takes. Who can build what they open can have them. */
    private Set<Ref> whoLivesWith(Population people, Ref faction) {
        return Stream.concat(Stream.of(faction), people.opens().flatMap(building -> known.getOrDefault(building, Set.of()).stream())).collect(toSet());
    }

    private Set<Ref> withAProtectorate(GameData game) {
        Set<Ref> who = game.winningOver().protectorateSlots().stream().flatMap(slots -> all(slots.onlyFor()).stream()).collect(toSet());
        return who.isEmpty() ? everybody : who;
    }

    private Set<Ref> whoGets(Event event) {
        return all(event.onlyFor()).stream().filter(faction -> !event.notFor().contains(faction)).collect(toSet());
    }

    private Set<Ref> whoGets(Hero hero, GameData game) {
        if (hero.sources().isEmpty()) {
            return everybody;
        }
        Set<Ref> withItsPeople = game.majorFactions().stream().filter(faction -> hero.faction().equals(Optional.of(faction.ref())))
                .flatMap(faction -> faction.populations().stream()).flatMap(people -> known.get(people.ref()).stream()).collect(toSet());
        return hero.sources().stream().flatMap(source ->
                (source.way() == Source.Way.DRAW && hero.drawnWithPopulation() ? withItsPeople : all(source.onlyFor())).stream()).collect(toSet());
    }

    private Set<Ref> whoGets(CouncilPeople people) {
        return Stream.concat(people.random().stream().map(this::whoGets),
                people.heroes().stream().map(hero -> known.getOrDefault(hero.quest(), everybody))).flatMap(Set::stream).collect(toSet());
    }

    private Set<Ref> whoGets(RandomNotables notables) {
        return notables.of().map(Set::of).orElseGet(() ->
                everybody.stream().filter(faction -> !notables.notOf().equals(Optional.of(faction))).collect(toSet()));
    }
}
