package ewshop.application.old;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.domain.Building;
import ewshop.domain.Cities;
import ewshop.domain.GameData;
import ewshop.domain.OldBuilding;
import ewshop.domain.Ref;
import ewshop.domain.Resource.Extractor;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * Finds the District, improvement, resource or extractor that an old link means. The old Codex had a page for each level and for each copy
 * for one faction, and many of those copies are gone.
 *
 * @param pages what has a page of its own today, by its key
 * @param names what still has a name, for a level the District that it belongs to
 * @param old   what the old Codex had, by its key
 */
public record OldBuildings(Map<String, Ref> pages, Map<String, List<Ref>> names, Map<String, OldBuilding> old) {

    public static OldBuildings of(GameData game) {
        Cities cities = game.cities();
        Stream<Ref> resources = cities.resources().stream()
                .flatMap(resource -> Stream.concat(Stream.of(resource.ref()), resource.extractor().stream().map(Extractor::ref)));
        record Name(String name, Ref ref) {}
        Stream<Name> names = cities.buildings().stream().map(building -> new Name(building.ref().name(), building.ref()));
        Stream<Name> levels = cities.districts().stream().flatMap(district -> district.levels().stream()
                .filter(level -> level.name() != null).map(level -> new Name(level.name(), district.building().ref())));
        return new OldBuildings(
                Stream.concat(cities.buildings().stream().map(Building::ref), resources)
                        .collect(toUnmodifiableMap(Ref::key, Function.identity(), (first, _) -> first)),
                Stream.concat(names, levels).distinct().collect(groupingBy(Name::name, mapping(Name::ref, toList()))),
                game.oldBuildings().stream().collect(toUnmodifiableMap(OldBuilding::key, Function.identity(), (first, _) -> first)));
    }

    /** @return itself, its first level, or the only one that has its name today. Empty when nothing has it, or more than one */
    public Optional<Ref> find(String key) {
        return Optional.ofNullable(pages.get(key)).or(() -> Optional.ofNullable(old.get(key)).flatMap(this::today));
    }

    private Optional<Ref> today(OldBuilding building) {
        List<Ref> namesakes = names.getOrDefault(building.name(), List.of());
        return Optional.ofNullable(pages.get(building.firstLevel()))
                .or(() -> namesakes.size() == 1 ? Optional.of(namesakes.getFirst()) : Optional.empty());
    }
}
