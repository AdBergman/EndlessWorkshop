package ewshop.core.faction;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;

/**
 * The people of a faction.
 *
 * @param effects    of each one in a City
 * @param collection what the empire gets for having so many of them
 * @param madeBy     the actions and Districts that make them
 */
public record Population(Ref ref, Optional<List<Piece>> text, List<EffectLine> effects, List<Step> collection, List<Ref> madeBy) {}
