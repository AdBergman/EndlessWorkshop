package ewshop.domain;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * @param classes   the class of every one of these units, once
 * @param abilities every ability of these units, once: many units share one
 * @param criticalDamagePercent what a critical hit deals, in percent of the most damage that the unit can do; null when not known
 * @param veterancy what every unit gains with each level, from level 1. Heroes have levels of their own. Null when not known
 * @param fight     the rules of a battle that hold for every unit
 */
public record Units(List<Unit> units, List<UnitClass> classes, List<Ability> abilities, @Nullable Integer criticalDamagePercent,
                    @Nullable List<VeterancyLevel> veterancy, Fight fight) {}
