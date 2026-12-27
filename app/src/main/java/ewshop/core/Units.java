package ewshop.core;

import java.util.List;

/**
 * @param classes   the class of every one of these units, once
 * @param abilities every ability of these units, once: many units share one
 */
public record Units(List<Unit> units, List<UnitClass> classes, List<Ability> abilities) {}
