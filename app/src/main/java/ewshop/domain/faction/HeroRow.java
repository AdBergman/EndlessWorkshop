package ewshop.domain.faction;

import ewshop.domain.Hero;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Stream;

/**
 * What the page of a faction says about a hero. The fields are those of {@link Hero}.
 *
 * @param faction whose it is. On the page of a faction that can be another one
 * @param health  at level 1, without what the hero wears
 */
public record HeroRow(Ref ref, Optional<Ref> faction, String heroClass, Ref unitClass, int health, List<Ref> traits, List<Source> sources) {

    /** Its own, and then those that are not, but that only this faction can get. */
    public static List<HeroRow> of(Ref faction, List<Hero> heroes) {
        Predicate<Hero> isOwn = hero -> hero.faction().equals(Optional.of(faction));
        return Stream.concat(heroes.stream().filter(isOwn), heroes.stream().filter(isOwn.negate()).filter(hero -> comesOnlyTo(faction, hero)))
                .map(hero -> new HeroRow(hero.ref(), hero.faction(), hero.heroClass(), hero.unitClass(), hero.start().health(), hero.traits(),
                        hero.sources())).toList();
    }

    private static boolean comesOnlyTo(Ref faction, Hero hero) {
        return !hero.sources().isEmpty() && hero.sources().stream().allMatch(source -> source.onlyFor().equals(List.of(faction)));
    }
}
