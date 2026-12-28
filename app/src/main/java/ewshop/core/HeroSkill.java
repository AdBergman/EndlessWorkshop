package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * @param level      the hero's level that opens it; 0 is from the start
 * @param active     how it is used in a battle; empty when it always works
 * @param needs      all the skills that a hero must have first
 * @param replacedBy a hero who has one of these no longer has this one
 */
public record HeroSkill(Ref ref, int level, Optional<Active> active, List<EffectLine> effects, List<Ref> needs, List<Ref> replacedBy) {

    /**
     * @param use   how often, in words, such as "Once in a battle"
     * @param range in tiles, 0 is where the hero stands; empty when it reaches as far as the hero's own attack
     */
    public record Active(String use, Optional<Integer> range) {}
}
