package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Ref;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Stream;

/** What an affinity opens and closes: by itself, by a trait that comes with it, and through a technology that it opens or closes. */
final class AffinityGates {
    /** What a faction cannot have only because it has none of the things that unlock it. */
    private static final String LOCKED = """
            SELECT path AS thing, substr(place, 12, instr(place, '.unlockedBy[') - 12) AS faction, to_path AS unlocker
            FROM derived_links WHERE field = 'factionGate' AND place LIKE '$.excluded.%.unlockedBy[%'
            """;

    private record Locked(String thing, String faction, String unlocker) {}

    record Gates(List<Ref> opens, List<Ref> closes) {}

    private final Factions factions;
    private final TraitReader traits;
    private final Map<String, Ref> known;
    /** By faction, then by thing: everything that unlocks it. */
    private final Map<String, Map<String, Set<String>>> locked;
    private final Set<String> forSale;

    /**
     * @param known       everything that a player can have
     * @param canBeBought asks about a trait
     */
    AffinityGates(Export export, Catalogue catalogue, Factions factions, TraitReader traits, Collection<Ref> known, Predicate<String> canBeBought) {
        this.factions = factions;
        this.traits = traits;
        Set<Ref> all = Set.copyOf(known);
        this.known = catalogue.all().stream().filter(entry -> all.contains(entry.ref())).collect(toMap(Catalogue.Entry::path, Catalogue.Entry::ref));
        List<Locked> rows = export.sql(LOCKED).query(Locked.class).list();
        export.bad().reportIfNone("thing that a faction cannot unlock", rows.stream());
        locked = rows.stream().collect(groupingBy(Locked::faction, groupingBy(Locked::thing, mapping(Locked::unlocker, toSet()))));
        forSale = traits.whatAsksForThem().filter(asks -> canBeBought.test(asks.trait())).map(TraitReader.Opened::thing).collect(toSet());
    }

    /**
     * @param faction that begins with the affinity
     * @param comes   the affinity and the traits that come with it
     */
    Gates of(String faction, Collection<String> comes) {
        Set<String> opened = withMore(comes.stream().flatMap(traits::pathsItOpens), some -> locked.entrySet().stream()
                .filter(other -> !other.getKey().equals(faction)).flatMap(other -> other.getValue().entrySet().stream())
                .filter(thing -> some.containsAll(thing.getValue()) && factions.openTo(thing.getKey()).contains(faction)).map(Map.Entry::getKey));
        // What needs a trait that anybody can buy is not closed for good.
        Set<String> closed = withMore(comes.stream().flatMap(traits::pathsItCloses), some -> locked.getOrDefault(faction, Map.of())
                .entrySet().stream()
                .filter(thing -> thing.getValue().stream().anyMatch(some::contains) && thing.getValue().stream().noneMatch(forSale::contains))
                .map(Map.Entry::getKey));
        return new Gates(
                withoutVersions(opened, other -> closed.contains(other) || factions.openTo(other).size() * 2 > factions.major().size()),
                withoutVersions(closed, other -> opened.contains(other) || factions.openTo(other).contains(faction) && !forSale.contains(other)));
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
