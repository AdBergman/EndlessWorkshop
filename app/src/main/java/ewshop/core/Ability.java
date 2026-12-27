package ewshop.core;

import java.util.List;

/** @param ofClass comes with the class of a unit, and says what the class says already, sometimes in other words */
public record Ability(Ref ref, List<EffectLine> effects, boolean ofClass) {}
