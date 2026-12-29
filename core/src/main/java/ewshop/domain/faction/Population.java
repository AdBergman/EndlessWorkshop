package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * The people of a faction.
 *
 * @param explainedBy the trait with its name, which says what it is about
 * @param eats        every turn, in a City of the faction that it belongs to. Null when the game file does not say
 * @param effects     of each one in a City
 * @param work        what one of them has to work as for some of these effects, such as Artisans
 * @param collection  what the empire gets for having so many of them
 * @param madeBy      the actions and Districts that make them
 */
public record Population(Ref ref, Optional<List<Piece>> text, Optional<Ref> explainedBy, @Nullable Food eats, List<EffectLine> effects,
                         List<String> work, List<Step> collection, List<Ref> madeBy) {

    /** @param of Food, or Dust for a faction whose people do not eat */
    public record Food(int amount, Ref of) {}

    /** What the empire may build with enough of them. */
    public Stream<Ref> opens() {
        return collection.stream().flatMap(step -> step.opens().stream());
    }
}
