package ewshop.core.faction;

import ewshop.core.Hero;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;

/**
 * What the page of a faction says about a hero.
 *
 * @param health at level 1, without what the hero wears
 */
public record HeroRow(Ref ref, String heroClass, Ref unitClass, int health, List<Ref> traits) {

    public static List<HeroRow> of(Ref faction, List<Hero> heroes) {
        return heroes.stream().filter(hero -> hero.faction().equals(Optional.of(faction)))
                .map(hero -> new HeroRow(hero.ref(), hero.heroClass(), hero.unitClass(), hero.start().health(), hero.traits())).toList();
    }
}
