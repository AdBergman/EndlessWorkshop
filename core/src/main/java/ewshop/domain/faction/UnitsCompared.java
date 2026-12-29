package ewshop.domain.faction;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Combat;
import ewshop.domain.Cost;
import ewshop.domain.Ref;
import ewshop.domain.Unit;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * The units of a version against those of the original. The same unit has the same name in both, and a key of its own.
 *
 * @param different only those with another value
 * @param onlyHere  units that the original has not
 * @param onlyThere units that only the original has
 */
public record UnitsCompared(List<Difference> different, List<Ref> onlyHere, List<Ref> onlyThere) {

    /** Null for a number that the game file does not say. */
    public record Both<T>(@Nullable T here, @Nullable T there) {
        static <T> Optional<Both<T>> ifDifferent(@Nullable T here, @Nullable T there) {
            return Objects.equals(here, there) ? Optional.empty() : Optional.of(new Both<>(here, there));
        }
    }

    public record Damage(int min, int max) {}

    /** With neither of the two, it does not come with an Era. */
    public record Comes(boolean fromTheStart, Optional<Integer> era) {}

    public record Origin(Optional<Ref> evolvesFrom) {}

    public static UnitsCompared of(Ref here, Ref there, List<Unit> units) {
        List<Unit> own = of(here, units);
        List<Unit> others = of(there, units);
        return new UnitsCompared(
                own.stream().flatMap(unit -> withTheNameOf(unit, others).map(other -> Difference.of(unit, other)).stream())
                        .filter(difference -> !difference.isSame()).toList(),
                own.stream().filter(unit -> withTheNameOf(unit, others).isEmpty()).map(Unit::ref).toList(),
                others.stream().filter(unit -> withTheNameOf(unit, own).isEmpty()).map(Unit::ref).toList());
    }

    /** The first forms first. */
    private static List<Unit> of(Ref faction, List<Unit> units) {
        return units.stream().filter(unit -> unit.faction().equals(Optional.of(faction)))
                .sorted(Comparator.comparing(Unit::tier).thenComparing(Unit::ref, Ref.BY_NAME)).toList();
    }

    private static Optional<Unit> withTheNameOf(Unit unit, List<Unit> others) {
        return others.stream().filter(other -> other.ref().name().equals(unit.ref().name())).findFirst();
    }

    /** By name: the same ability can have a key of its own in each of them. */
    private static List<Ref> without(List<Ref> known, List<Ref> all) {
        return all.stream().filter(one -> known.stream().noneMatch(other -> other.name().equals(one.name()))).toList();
    }

    /**
     * Everything that the page of the units says about one of them, but only what is not the same in both. A value that is the same is empty.
     *
     * @param step      evolutions from the first form, which is 0
     * @param costs     in the first Era in which both can be had and do not cost the same
     * @param abilities those that the other one lacks
     */
    @Builder
    public record Difference(Ref unit, Optional<Both<Ref>> unitClass, Optional<Both<Integer>> step, Optional<Both<Integer>> health,
                             Optional<Both<Damage>> damage, Optional<Both<Integer>> defense, Optional<Both<Double>> criticalChance,
                             Optional<Both<Integer>> movement, Optional<Both<Integer>> range, Optional<Both<Integer>> upkeep,
                             Optional<Both<Comes>> comes, Optional<Both<Origin>> origin, Optional<Both<List<Cost>>> costs,
                             Optional<Both<List<Ref>>> abilities) {

        static Difference of(Unit here, Unit there) {
            return builder().unit(here.ref())
                    .unitClass(Both.ifDifferent(here.unitClass(), there.unitClass()))
                    .step(Both.ifDifferent(here.tier(), there.tier()))
                    .health(fight(here, there, Combat::health))
                    .damage(fight(here, there, combat -> new Damage(combat.damageMin(), combat.damageMax())))
                    .defense(fight(here, there, Combat::defense))
                    .criticalChance(fight(here, there, Combat::criticalChance))
                    .movement(fight(here, there, Combat::movement))
                    .range(Both.ifDifferent(here.range(), there.range()))
                    .upkeep(Both.ifDifferent(here.upkeep(), there.upkeep()))
                    .comes(Both.ifDifferent(new Comes(here.fromTheStart(), here.era()), new Comes(there.fromTheStart(), there.era())))
                    .origin(here.evolvesFrom().map(Ref::name).equals(there.evolvesFrom().map(Ref::name)) ? Optional.empty()
                            : Optional.of(new Both<>(new Origin(here.evolvesFrom()), new Origin(there.evolvesFrom()))))
                    .costs(costs(here, there))
                    .abilities(abilities(here, there))
                    .build();
        }

        private static <T> Optional<Both<T>> fight(Unit here, Unit there, Function<Combat, T> value) {
            return Both.ifDifferent(here.combat() == null ? null : value.apply(here.combat()), there.combat() == null ? null : value.apply(there.combat()));
        }

        /** Those of the first Era in which both can be had and do not cost the same. That one of them comes earlier is another Era, not a price. */
        private static Optional<Both<List<Cost>>> costs(Unit here, Unit there) {
            int inBoth = Math.max(here.era().orElse(0), there.era().orElse(0));
            Stream<Integer> later = Stream.of(here, there).flatMap(unit -> unit.costs().stream()).flatMap(cost -> cost.fromEra().stream());
            return Stream.concat(Stream.of(inBoth), later.filter(era -> era > inBoth).sorted())
                    .map(era -> new Both<>(costs(era, here), costs(era, there)))
                    .filter(both -> !payment(both.here()).equals(payment(both.there()))).findFirst();
        }

        private static List<Cost> costs(int era, Unit unit) {
            return unit.costs().stream().collect(groupingBy(Cost::currency, LinkedHashMap::new, toList())).values().stream()
                    .map(prices -> Cost.from(era, prices).getFirst()).toList();
        }

        private static Set<Cost> payment(List<Cost> costs) {
            return costs.stream().map(Cost::withoutEra).collect(toSet());
        }

        private static Optional<Both<List<Ref>>> abilities(Unit here, Unit there) {
            var both = new Both<>(without(there.abilities(), here.abilities()), without(here.abilities(), there.abilities()));
            return both.equals(new Both<List<Ref>>(List.of(), List.of())) ? Optional.empty() : Optional.of(both);
        }

        boolean isSame() {
            return Stream.of(unitClass, step, health, damage, defense, criticalChance, movement, range, upkeep, comes, origin, costs, abilities)
                    .allMatch(Optional::isEmpty);
        }
    }
}
