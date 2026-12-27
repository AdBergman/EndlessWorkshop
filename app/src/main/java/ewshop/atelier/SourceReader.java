package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Source.Opens;
import ewshop.core.Source.Way;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** When a thing can be had, and every way to get it. The export writes this alike for units, buildings, items, heroes and technologies. */
final class SourceReader {
    private static final String NAMES = """
            SELECT path, title FROM names
            WHERE visibility = 'public' AND title IS NOT NULL
              AND path IN (SELECT to_path FROM derived_links WHERE field = 'sources' AND place LIKE '$.from[%].key')
            """;

    private record Name(String path, String title) {}

    private record Sources(@Nullable Integer era, List<Route> from) {}

    private record Route(String kind, @Nullable Integer era, @Nullable String opens, @Nullable Integer step, @Nullable String when,
                         @Nullable Object drawn, @Nullable List<String> factions) {}

    /** @param era the first Era; empty from the start, and for what does not come with an Era */
    record Availability(boolean fromTheStart, Optional<Integer> era, List<Source> ways) {}

    private final Catalogue catalogue;
    private final Map<String, Sources> sources;
    private final Map<String, Map<String, String>> links;
    private final Map<String, String> names;
    private final long majorFactions;

    SourceReader(Export export, Catalogue catalogue, RichText texts) {
        this.catalogue = catalogue;
        sources = export.field("sources", Sources.class);
        links = export.links("sources");
        names = export.sql(NAMES).query(Name.class).stream()
                .flatMap(name -> texts.plain(name.title).map(words -> new Name(name.path, words)).stream())
                .collect(toMap(Name::path, Name::title));
        majorFactions = catalogue.all().stream().filter(entry -> entry.ref().kind() == Kind.MAJOR_FACTION).count();
    }

    Availability of(String path) {
        Sources found = Optional.ofNullable(sources.get(path)).orElseThrow(() -> new IllegalStateException("does not say how to get it"));
        List<Source> ways = IntStream.range(0, found.from.size())
                .mapToObj(index -> source(found.from.get(index), "$.from[" + index + "]", links.getOrDefault(path, Map.of())))
                .distinct().toList();
        return new Availability(isTheStart(found.era), era(found.era), ways);
    }

    private Source source(Route route, String place, Map<String, String> links) {
        String key = links.get(place + ".key");
        Optional<Ref> from = Stream.of(key, links.get(place + ".pathMapper")).flatMap(path -> catalogue.at(path).stream()).findFirst();
        return new Source(way(route), from, from.isPresent() ? Optional.empty() : Optional.ofNullable(key).map(names::get),
                Optional.ofNullable(route.opens).map(word -> constant(Opens.values(), word)),
                era(route.era), Optional.ofNullable(route.step), route.drawn != null, onlyFor(route));
    }

    private static Way way(Route route) {
        return "startingArmy".equals(route.when) ? Way.STARTING_ARMY : constant(Way.values(), route.kind);
    }

    /** A way for all major factions is a way for everybody. */
    private List<Ref> onlyFor(Route route) {
        boolean everybody = route.factions == null || route.factions.size() == majorFactions;
        return everybody ? List.of() : route.factions.stream().map(catalogue::withKey).toList();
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
