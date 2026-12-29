package ewshop.domain;

import org.jspecify.annotations.Nullable;

/**
 * What a unit gains when it reaches a level of veterancy. The same for every unit, and it comes on top of the levels before: with 5% at each
 * level, a unit of level 3 has 15% more than without any.
 *
 * @param experience    what it needs from the level before; null when not known
 * @param healthPercent of the Health it has without any level
 * @param damagePercent of the damage it has without any level, the lowest and the highest
 * @param defense       points
 */
public record VeterancyLevel(int level, @Nullable Integer experience, int healthPercent, int damagePercent, int defense) {}
