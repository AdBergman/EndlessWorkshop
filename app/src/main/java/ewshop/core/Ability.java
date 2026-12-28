package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * @param ofClass comes with the class of a unit, and says what the class says already, sometimes in other words
 * @param active  how it is used in a battle; empty when it always works
 */
public record Ability(Ref ref, List<EffectLine> effects, boolean ofClass, Optional<Active> active) {}
