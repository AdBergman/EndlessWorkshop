package ewshop.application.codex;

import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.WinningOver.OtherMeal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * What a population needs, and what enough of it brings.
 *
 * @param of           the same as on the page of its faction
 * @param baseFoodCost what the first one costs a City. Empty where no Food makes it, and where the file does not say
 * @param otherMeals   the factions with which it does not eat Food. Empty for the people that only one faction has: what they eat is for this one
 */
public record People(Population of, Optional<Integer> baseFoodCost, List<OtherMeal> otherMeals) {

    /** Everybody's, by the population. */
    static Map<Ref, People> of(GameData game) {
        Stream<People> ofOneFaction = game.majorFactions().stream().flatMap(faction -> faction.populations().stream()
                .map(people -> new People(people, foodCost(people, game).filter(_ -> hasUseForFood(faction, game)), List.of())));
        Stream<People> ofAnybody = Stream.concat(game.minorFactions().stream().flatMap(faction -> faction.populations().stream()),
                game.codex().peopleOfNoFaction().stream()).map(people -> new People(people, foodCost(people, game), game.winningOver().otherMeals()));
        return Stream.concat(ofOneFaction, ofAnybody).collect(toUnmodifiableMap(people -> people.of.ref(), Function.identity(), (first, _) -> first));
    }

    private static Optional<Integer> foodCost(Population people, GameData game) {
        return Optional.ofNullable(game.codex().baseFoodCost().get(people.ref()));
    }

    private static boolean hasUseForFood(MajorFaction faction, GameData game) {
        return !game.noUseFor().getOrDefault(faction.ref().key(), List.of()).contains(Yield.Kind.FOOD);
    }
}
