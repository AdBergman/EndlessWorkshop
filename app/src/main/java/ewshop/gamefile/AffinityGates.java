package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Ref;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** What an affinity opens and closes: by itself, by a trait that comes with it, and through a technology that it opens or closes. */
final class AffinityGates {
    /** What a faction cannot have only because it has none of the things that unlock it. */
    private static final String LOCKED = """
            SELECT path AS thing, substr(place, 12, instr(place, '.unlockedBy[') - 12) AS faction, to_path AS unlocker
            FROM derived_links WHERE field = 'factionGate' AND place LIKE '$.excluded.%.unlockedBy[%'
            """;

    /** Every way to get a thing. One that is no thing itself, such as the start of the game, has no path. */
    private static final String WAYS = """
            SELECT sources.path AS thing, link.to_path AS way
            FROM derived_fields sources, json_each(sources.value, '$.from') one
            LEFT JOIN derived_links link ON link.path = sources.path AND link.field = 'sources' AND link.place = '$.from[' || one.key || '].key'
            WHERE sources.field = 'sources'
            """;

    private record Locked(String thing, String faction, String unlocker) {}

    private record Way(String thing, @Nullable String way) {}

    private record Action(String by, String of) {}

    /** @param unless for some of what it closes: the traits for sale that open another way to it */
    record Gates(List<Ref> opens, List<Ref> closes, Map<Ref, List<Ref>> unless) {}

    private final Factions factions;
    private final TraitReader traits;
    private final Map<String, Ref> known;
    /** By faction, then by thing: everything that unlocks it. */
    private final Map<String, Map<String, Set<String>>> locked;
    private final Map<String, List<Way>> ways;
    private final Map<String, List<String>> actions;
    /** By the trait that a thing asks for: the one that a player can buy. */
    private final Map<String, Ref> sold;
    /** By thing: those of the traits that it asks for. */
    private final Map<String, List<String>> forSale;

    /**
     * @param things everything that a player can have, beside actions
     * @param soldAs the trait that a player can buy for one that a thing asks for
     */
    AffinityGates(Export export, Catalogue catalogue, Factions factions, TraitReader traits, Collection<Ref> things,
                  Function<String, Optional<Ref>> soldAs) {
        this.factions = factions;
        this.traits = traits;
        List<Action> unlocked = export.sql(RelationReader.ACTIONS).query(Action.class).list();
        actions = unlocked.stream().collect(groupingBy(Action::by, mapping(Action::of, toList())));
        Set<Ref> all = Stream.concat(things.stream(), unlocked.stream().flatMap(action -> catalogue.at(action.of).stream())).collect(toSet());
        this.known = catalogue.all().stream().filter(entry -> all.contains(entry.ref())).collect(toMap(Catalogue.Entry::path, Catalogue.Entry::ref));
        List<Locked> rows = export.sql(LOCKED).query(Locked.class).list();
        export.bad().reportIfNone("thing that a faction cannot unlock", rows.stream());
        locked = rows.stream().collect(groupingBy(Locked::faction, groupingBy(Locked::thing, mapping(Locked::unlocker, toSet()))));
        List<TraitReader.Opened> asking = traits.whatAsksForThem().toList();
        sold = asking.stream().map(TraitReader.Opened::trait).distinct().filter(trait -> soldAs.apply(trait).isPresent())
                .collect(toMap(trait -> trait, trait -> soldAs.apply(trait).orElseThrow()));
        forSale = asking.stream().filter(asks -> sold.containsKey(asks.trait()))
                .collect(groupingBy(TraitReader.Opened::thing, mapping(TraitReader.Opened::trait, toList())));
        ways = export.sql(WAYS).query(Way.class).stream().collect(groupingBy(Way::thing));
    }

    /**
     * @param faction that begins with the affinity
     * @param comes   the affinity and the traits that come with it
     */
    Gates of(String faction, Collection<String> comes) {
        Stream<String> atOnce = comes.stream()
                .flatMap(trait -> Stream.concat(traits.pathsItOpens(trait), actions.getOrDefault(trait, List.of()).stream()));
        Set<String> opened = withMore(atOnce, some -> locked.entrySet().stream()
                .filter(other -> !other.getKey().equals(faction)).flatMap(other -> other.getValue().entrySet().stream())
                .filter(thing -> some.containsAll(thing.getValue()) && factions.openTo(thing.getKey()).contains(faction)).map(Map.Entry::getKey));
        // What needs a trait that anybody can buy is not closed for good.
        Set<String> closed = withMore(comes.stream().flatMap(traits::pathsItCloses), some -> locked.getOrDefault(faction, Map.of())
                .entrySet().stream()
                .filter(thing -> thing.getValue().stream().anyMatch(some::contains) && thing.getValue().stream().noneMatch(forSale::containsKey))
                .map(Map.Entry::getKey));
        Map<String, List<Ref>> needATrait = ways.keySet().stream()
                .filter(thing -> !closed.contains(thing) && factions.openTo(thing).contains(faction) && isOnlyLeftWithATrait(thing, closed, comes))
                .collect(toMap(thing -> thing, thing -> ways.get(thing).stream()
                        .flatMap(way -> forSale.getOrDefault(way.way, List.of()).stream()).map(sold::get).distinct().toList()));
        Set<String> lost = Stream.concat(closed.stream(), needATrait.keySet().stream()).collect(toSet());
        return new Gates(
                withoutVersions(opened, other -> closed.contains(other) || factions.openTo(other).size() * 2 > factions.major().size()),
                withoutVersions(lost, other -> opened.contains(other) || factions.openTo(other).contains(faction) && !forSale.containsKey(other)),
                needATrait.entrySet().stream().filter(thing -> known.containsKey(thing.getKey()))
                        .collect(toMap(thing -> known.get(thing.getKey()), Map.Entry::getValue, (first, _) -> first)));
    }

    /** The affinity closes a way to it, and each one that is left hangs on a trait that has to be bought. */
    private boolean isOnlyLeftWithATrait(String thing, Set<String> closed, Collection<String> comes) {
        List<Way> left = ways.get(thing).stream().filter(way -> !closed.contains(way.way)).toList();
        return !left.isEmpty() && left.size() < ways.get(thing).size() && left.stream().allMatch(way -> forSale.containsKey(way.way)
                && comes.stream().noneMatch(forSale.get(way.way)::contains));
    }

    private static Set<String> withMore(Stream<String> first, Function<Set<String>, Stream<String>> next) {
        Set<String> all = first.collect(toSet());
        boolean isMore = true;
        while (isMore) {
            isMore = all.addAll(next.apply(all).toList());
        }
        return all;
    }

    /** Some things have two records of the same name, and the affinity decides which of them an empire has. That opens and closes nothing. */
    private List<Ref> withoutVersions(Set<String> things, Predicate<String> isThereToo) {
        Set<String> others = known.keySet().stream().filter(path -> !things.contains(path) && isThereToo.test(path)).map(this::kindAndName)
                .collect(toSet());
        return things.stream().filter(known::containsKey).filter(path -> !others.contains(kindAndName(path))).map(known::get).distinct()
                .sorted(comparing(Ref::kind).thenComparing(Ref.BY_NAME)).toList();
    }

    private String kindAndName(String path) {
        return known.get(path).kind() + " " + known.get(path).name();
    }
}
