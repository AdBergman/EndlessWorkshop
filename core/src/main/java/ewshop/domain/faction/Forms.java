package ewshop.domain.faction;

import static java.util.stream.Collectors.groupingBy;

import ewshop.domain.Building;
import ewshop.domain.Cities;
import ewshop.domain.Ref;
import ewshop.domain.Technologies;
import ewshop.domain.Technology;
import ewshop.domain.Things;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;

/**
 * What factions have under the same name, but each in a form of its own: in another Era, or doing something else. Whoever compares factions
 * without knowing this takes such a thing for one that the others lack.
 */
public record Forms(List<Form<TechnologyRow>> technologies, List<Form<BuildingRow>> buildings) {

    /** @param factions who has this one */
    public record Form<T>(T row, List<Ref> factions) {}

    /** By the Era in which the first one has it, and all forms of a thing after each other. */
    public static Forms of(Technologies technologies, Cities cities, Things things) {
        List<Technology> all = technologies.technologies();
        return new Forms(
                inSeveralForms(all, Technology::ref, Technology::onlyFor, technology -> technology.era().orElse(Integer.MAX_VALUE)).stream()
                        .map(technology -> new Form<>(TechnologyRow.of(technology, all), technology.onlyFor())).toList(),
                inSeveralForms(cities.buildings(), Building::ref, Building::onlyFor, building -> building.era().orElse(Integer.MAX_VALUE)).stream()
                        .map(building -> new Form<>(BuildingRow.of(List.of(building), cities, things).getFirst(), building.onlyFor())).toList());
    }

    /** What is for all factions cannot have another form for one of them. */
    private static <T> List<T> inSeveralForms(List<T> all, Function<T, Ref> ref, Function<T, List<Ref>> onlyFor, Function<T, Integer> era) {
        Comparator<T> byEra = Comparator.comparing(era);
        return all.stream().filter(one -> !onlyFor.apply(one).isEmpty()).collect(groupingBy(one -> ref.apply(one).name())).values().stream()
                .filter(forms -> forms.size() > 1)
                .map(forms -> forms.stream().sorted(byEra.thenComparing(one -> ref.apply(one).key())).toList())
                .sorted(Comparator.comparing((List<T> forms) -> era.apply(forms.getFirst())).thenComparing(forms -> ref.apply(forms.getFirst()).name()))
                .flatMap(Collection::stream).toList();
    }
}
