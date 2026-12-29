package ewshop.gamefile;

import static java.util.Comparator.comparing;

import ewshop.domain.District.Adjacency;
import ewshop.domain.District.Beside;
import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import ewshop.gamefile.DistrictIndex.HigherLevels;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import org.jspecify.annotations.Nullable;

/** Reads what the neighbours of a District add, and which neighbours those are. */
final class AdjacencyReader {
    private static final String NEIGHBOURS = "OwnSynergyReferences";
    private static final int ALL_AROUND = 6;
    private static final Pattern WHAT = Pattern.compile(".*?\\badjacent (?:to )?(.+)");

    private record Conditions(@Nullable Neighbour neighbour) {}

    /** @param names tags for a District, kinds of terrain for a Terrain, and nothing for a River or an Anomaly */
    private record Neighbour(String kind, List<String> names) {}

    /** @param tiles so many neighbours count at most */
    private record MaxStack(int tiles) {}

    private final EffectReader effects;
    private final YieldReader yields;
    private final DistrictIndex districts;
    private final Factions factions;
    private final Map<String, Conditions> conditions;
    private final Map<String, Map<String, String>> links;
    private final Map<String, MaxStack> limits;

    AdjacencyReader(Export export, EffectReader effects, YieldReader yields, DistrictIndex districts, Factions factions) {
        this.effects = effects;
        this.yields = yields;
        this.districts = districts;
        this.factions = factions;
        conditions = export.field("synergyConditions", Conditions.class);
        links = export.links("synergyConditions");
        limits = export.field("maxStack", MaxStack.class);
    }

    List<Adjacency> of(String path) {
        return effects.applied(path, NEIGHBOURS).stream()
                .flatMap(synergy -> effects.linesOf(List.of(synergy)).stream().map(line -> adjacency(synergy, line))).distinct().toList();
    }

    private Adjacency adjacency(String synergy, EffectLine line) {
        List<Yield> changes = yields.changesIn(line, List.of());
        Optional<Yield> change = changes.size() == 1 ? Optional.of(changes.getFirst()) : Optional.empty();
        return new Adjacency(line.text(), change.map(Yield::of), change.flatMap(Yield::amount), isForEach(synergy), beside(synergy, line));
    }

    private boolean isForEach(String synergy) {
        int tiles = Optional.ofNullable(limits.get(synergy))
                .orElseThrow(() -> new IllegalStateException("does not say how many neighbours count")).tiles;
        if (tiles != 1 && tiles != ALL_AROUND) {
            throw new IllegalStateException("counts at most " + tiles + " neighbours, and the site has no words for that");
        }
        return tiles == ALL_AROUND;
    }

    /** Only Districts have names in the file that lead to a page. The others are called what the line calls them. */
    private List<Beside> beside(String synergy, EffectLine line) {
        Neighbour neighbour = Optional.ofNullable(conditions.get(synergy)).map(Conditions::neighbour)
                .orElseThrow(() -> new IllegalStateException("does not say which neighbour counts"));
        List<String> tags = !neighbour.kind.equals("District") ? List.of() : IntStream.range(0, neighbour.names.size())
                .mapToObj(index -> links.getOrDefault(synergy, Map.of()).get("$.neighbour.names[" + index + "]")).toList();
        List<List<Catalogue.Entry>> found = tags.stream().map(districts::withTag).toList();
        if (!found.isEmpty() && found.stream().noneMatch(List::isEmpty)) {
            return found.stream().map(this::beside).toList();
        }
        Matcher what = WHAT.matcher(line.words());
        if (!what.matches()) {
            throw new IllegalStateException("does not call its neighbour by a name: " + line.words());
        }
        Optional<HigherLevels> levels = districts.withTagsOfHigherLevels(tags);
        if (levels.isPresent()) {
            return List.of(beside(what.group(1), levels.get()));
        }
        List<String> names = List.of(what.group(1).split(" or "));
        return (names.size() == neighbour.names.size() ? names : List.of(what.group(1))).stream()
                .map(name -> new Beside(name, List.of(), Optional.empty())).toList();
    }

    /** The game's line names only the lowest of them: "District - Level 2". */
    private static Beside beside(String lowest, HigherLevels levels) {
        String name = levels.to() == levels.from() ? lowest : lowest + (levels.to() == levels.from() + 1 ? " or " : " to ") + levels.to();
        return new Beside(name, levels.districts(), Optional.of(levels.from()));
    }

    /** Called by the name that most factions know: the Works, and not the Sand Fabrik of one faction. */
    private Beside beside(List<Catalogue.Entry> some) {
        Catalogue.Entry common = some.stream().max(comparing(district -> factions.openTo(district.path()).size())).orElseThrow();
        return new Beside(common.ref().name(), some.stream().map(Catalogue.Entry::ref).sorted(Ref.BY_NAME).toList(),
                Optional.empty());
    }
}
