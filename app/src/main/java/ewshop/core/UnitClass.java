package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * Such as Infantry. Its effects are those of every unit of the class.
 *
 * @param never what only its tooltip says
 */
public record UnitClass(Ref ref, List<EffectLine> effects, Optional<List<EffectLine>> never) {}
