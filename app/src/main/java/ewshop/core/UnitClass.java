package ewshop.core;

import java.util.List;

/** Such as Infantry. Its effects are those of every unit of the class. */
public record UnitClass(Ref ref, List<EffectLine> effects) {}
