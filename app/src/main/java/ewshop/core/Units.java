package ewshop.core;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * @param classes   the class of every one of these units, once
 * @param abilities every ability of these units, once: many units share one
 * @param criticalDamagePercent what a critical hit deals, in percent of the most damage that the unit can do; null when not known
 */
public record Units(List<Unit> units, List<UnitClass> classes, List<Ability> abilities, @Nullable Integer criticalDamagePercent) {}
