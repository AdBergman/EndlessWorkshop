package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;

import ewshop.core.Building.FactionEra;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Source.Opens;
import ewshop.core.Source.Way;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** When a thing can be had, and every way to get it. The export writes this alike for units, buildings, items, heroes and technologies. */
final class SourceReader {
    private static final String NAMES = """
            SELECT path, title FROM names
            WHERE visibility = 'public' AND title IS NOT NULL
              AND path IN (SELECT to_path FROM derived_links
                           WHERE field = 'sources' AND (place LIKE '$.from[%].key' OR place LIKE '$.hidden[%].key'))
            """;

    private record Name(String path, String title) {}

    /** @param hidden ways that the game gives without saying so */
    private record Sources(@Nullable Integer era, @Nullable Map<String, Integer> eras, List<Route> from, List<Route> hidden) {
        String usedList() {
            return from.isEmpty() ? "$.hidden" : "$.from";
        }

        List<Route> used() {
            return from.isEmpty() ? hidden : from;
        }
    }

    private record Route(String kind, @Nullable Integer era, @Nullable String opens, @Nullable Integer step, @Nullable String when,
                         @Nullable Object drawn, @Nullable List<String> factions) {}

    /** @param era the first Era; empty from the start, and for what does not come with an Era */
    record Availability(boolean fromTheStart, Optional<Integer> era, List<Source> ways) {}

    private final Catalogue catalogue;
    private final Factions factions;
    private final Map<String, Sources> sources;
    private final Map<String, Map<String, String>> links;
    private final Map<String, String> names;

    SourceReader(Export export, Catalogue catalogue, RichText texts, Factions factions) {
        this.catalogue = catalogue;
        this.factions = factions;
        sources = export.field("sources", Sources.class);
        links = export.links("sources");
        names = export.sql(NAMES).query(Name.class).stream()
                .flatMap(name -> texts.plain(name.title).map(words -> new Name(name.path, words)).stream())
                .collect(toMap(Name::path, Name::title));
    }

    Availability of(String path) {
        Sources found = Optional.ofNullable(sources.get(path)).orElseThrow(() -> new IllegalStateException("does not say how to get it"));
        return new Availability(isTheStart(found.era), era(found.era), ways(path, found.used(), found.usedList()));
    }

    /** The first Era for each faction, if it is not the same for all. */
    List<FactionEra> erasByFaction(String path) {
        Map<String, Integer> eras = Optional.ofNullable(sources.get(path)).map(Sources::eras).orElse(Map.of());
        if (Set.copyOf(eras.values()).size() < 2) {
            return List.of();
        }
        return eras.entrySet().stream().map(era -> new FactionEra(catalogue.withKey(era.getKey()), era.getValue()))
                .sorted(comparing(FactionEra::faction, Ref.BY_NAME)).toList();
    }

    /** Who can have it; an empty list means everybody. */
    List<Ref> onlyFor(String path) {
        return listed(factionsOf(path));
    }

    /**
     * Who can build it; an empty list means everybody. A City builds only what one of its ways opens. So a faction that none of them works
     * for is out, though the gate does not say so: the Necrophage never get what a Population of others brings.
     */
    List<Ref> buildersOf(String path) {
        boolean isLocked = sources.containsKey(path) && !sources.get(path).used().isEmpty();
        List<String> reached = reachedBy(path);
        return listed(factionsOf(path).stream().filter(faction -> !isLocked || reached.contains(faction)).toList());
    }

    /** The faction it belongs to: its own, or the only one that is given it. */
    Optional<Ref> ownerOf(String path) {
        List<String> takers = takersOf(path);
        return takers.size() == 1 ? factions.onlyFor(takers).stream().findFirst() : factions.ownerOf(path);
    }

    private List<Ref> listed(List<String> those) {
        if (those.isEmpty()) {
            throw new IllegalStateException("does not say who can have it");
        }
        return factions.onlyFor(those);
    }

    private List<String> factionsOf(String path) {
        List<String> open = factions.openTo(path);
        return open.isEmpty() ? takersOf(path) : open;
    }

    /** The factions that are given what is open to nobody by itself. */
    private List<String> takersOf(String path) {
        return factions.isGiven(path) ? reachedBy(path) : List.of();
    }

    /** The factions that one of its ways works for. A way that names no faction works for all of them. */
    private List<String> reachedBy(String path) {
        return Stream.ofNullable(sources.get(path)).flatMap(found -> found.used().stream())
                .flatMap(route -> (route.factions == null ? factions.major() : route.factions).stream()).distinct().toList();
    }

    private List<Source> ways(String path, List<Route> routes, String list) {
        return IntStream.range(0, routes.size()).filter(index -> isForAFactionOfTheGame(routes.get(index)))
                .mapToObj(index -> source(routes.get(index), list + "[" + index + "]", links.getOrDefault(path, Map.of())))
                .distinct().toList();
    }

    /** Some ways are only for factions that players make. Without this, "for nobody" would turn into "for all of them". */
    private static boolean isForAFactionOfTheGame(Route route) {
        return route.factions == null || !route.factions.isEmpty();
    }

    private Source source(Route route, String place, Map<String, String> links) {
        String key = links.get(place + ".key");
        Optional<Ref> from = Stream.of(key, links.get(place + ".pathMapper")).flatMap(path -> catalogue.at(path).stream()).findFirst();
        return new Source(way(route), from, from.isPresent() ? Optional.empty() : Optional.ofNullable(key).map(names::get),
                Optional.ofNullable(route.opens).map(word -> constant(Opens.values(), word)),
                era(route.era), Optional.ofNullable(route.step), route.drawn != null,
                route.factions == null ? List.of() : factions.onlyFor(route.factions));
    }

    private static Way way(Route route) {
        return "startingArmy".equals(route.when) ? Way.STARTING_ARMY : constant(Way.values(), route.kind);
    }

    /** The file writes the time before Era 1 as Era 0. */
    private static boolean isTheStart(@Nullable Integer era) {
        return era != null && era == 0;
    }

    private static Optional<Integer> era(@Nullable Integer era) {
        return Optional.ofNullable(era).filter(number -> number > 0);
    }

    private static <E extends Enum<E>> E constant(E[] all, String word) {
        return Arrays.stream(all).filter(one -> one.toString().equals(word)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("The site does not know the word " + word));
    }
}
