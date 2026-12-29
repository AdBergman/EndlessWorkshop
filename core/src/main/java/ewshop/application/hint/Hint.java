package ewshop.application.hint;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;

/**
 * What somebody gets who rests on a name: what kind of thing it is, what it does and where it comes from. The tale of a thing answers none
 * of these, so it is never here.
 *
 * @param is      "Technology, Era 1"
 * @param faction whose it is
 * @param text    what the game says about it; empty where that is only a tale
 * @param effects the first lines of what it does
 * @param never   lines of its tooltip that never happen by the rules of the game. They are not among the effects
 * @param from    a sentence: "Needs 5 Ametrine Population."
 */
public record Hint(Ref ref, String is, Optional<Ref> faction, Optional<List<Piece>> text, List<EffectLine> effects,
                   Optional<List<EffectLine>> never, Optional<String> from) {}
