package ewshop.domain;

import java.util.List;
import java.util.Optional;

/**
 * @param level      the hero's level that opens it; 0 is from the start
 * @param active     how it is used in a battle; empty when it always works
 * @param never      lines of its tooltip that never happen by the rules of the game
 * @param needs      all the skills that a hero must have first
 * @param replacedBy a hero who has one of these no longer has this one
 */
public record HeroSkill(Ref ref, int level, Optional<Active> active, List<EffectLine> effects, Optional<List<EffectLine>> never,
                        List<Ref> needs, List<Ref> replacedBy) {}
