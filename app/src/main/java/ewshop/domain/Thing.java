package ewshop.domain;

import java.util.List;
import java.util.Optional;
import lombok.With;

/**
 * What a tooltip or a search needs of anything that has a page.
 *
 * @param listed  a player can meet it or get it. The rest keeps its page, but is left out of lists and the search
 * @param levelOf the District of which this is a higher level. It has no page of its own
 * @param text    what the game says about it, or only the tale of it; the empty Optional means nothing
 * @param lore    the tale of it
 * @param never   lines of its tooltip that never happen by the rules of the game. They are not among the effects
 */
public record Thing(Ref ref, @With boolean listed, Optional<Ref> levelOf, @With Optional<Ref> faction, Optional<List<Piece>> text,
                    Optional<List<Piece>> lore, @With List<EffectLine> effects, @With List<EffectLine> never) {

    /** For answers, where a part without anything in it is not there. */
    public Optional<List<EffectLine>> neverHappens() {
        return Optional.of(never).filter(lines -> !lines.isEmpty());
    }
}
