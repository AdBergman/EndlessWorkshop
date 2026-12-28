package ewshop.core;

import java.util.List;
import java.util.Optional;

/**
 * What an empire can agree on with another one, or declare to it. "You" is the empire that proposes it.
 *
 * @param price    what it costs to propose and to cancel, in one or two sentences. It depends on more than a number can say
 * @param onlyIf   what must hold first
 * @param notWhile the relations between the two empires that forbid it
 * @param ends     the treaty that it takes the place of
 */
public record Treaty(Ref ref, Optional<List<Piece>> text, String price, Optional<String> onlyIf, Optional<String> notWhile,
                     Optional<String> ends, List<EffectLine> effects) {}
