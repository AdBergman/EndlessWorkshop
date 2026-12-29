package ewshop.domain;

import java.util.List;
import java.util.Optional;
import lombok.With;
import org.jspecify.annotations.Nullable;

/**
 * A District at its first level. The higher ones are no Districts of their own.
 *
 * @param builtBy      who builds it, for one that no City builds
 * @param adjacency    what its neighbours add
 * @param priceChanges what one that stands in the City does to the price of the next one there
 * @param placement    where it can stand; all of these hold
 * @param doubt        a sentence about the levels that are not sure for somebody: {@link Neighbours#notConfirmed}
 * @param traits       only for factions whose traits change something about it; first those about this kind of District
 */
@With
public record District(Building building, Optional<String> builtBy, List<Adjacency> adjacency, List<EffectLine> priceChanges,
                       List<Rule> placement, List<Level> levels, Optional<String> doubt, List<TraitChanges> traits) {

    /**
     * What the traits change that a faction begins with. What they take away stands on the lines of the building.
     *
     * @param lines   about this kind of District
     * @param general about every District of the faction, or about every one of a higher level
     */
    public record TraitChanges(Ref faction, List<EffectLine> lines, List<EffectLine> general) {}

    /**
     * @param of     empty for something else than a yield
     * @param amount below 0 for a loss
     * @param each   every neighbour of this kind counts. Otherwise a second one adds nothing
     * @param beside what the neighbour is; any of these
     */
    public record Adjacency(List<Piece> text, Optional<Yield.Kind> of, Optional<Integer> amount, boolean each, List<Beside> beside) {}

    /**
     * @param name      for several Districts the most common one
     * @param districts empty for what is no District, such as a River, and for a District of any kind
     * @param fromLevel the level from which these Districts count. Empty: from the first one on
     */
    public record Beside(String name, List<Ref> districts, Optional<Integer> fromLevel) {}

    /**
     * @param text   null when the file has the rule, but no words for it
     * @param byGame the words are the game's own
     */
    public record Rule(@Nullable List<Piece> text, boolean byGame) {}

    /**
     * @param number 2 or 3
     * @param name   null when the game has no name for it
     * @param needs  what must stand beside it, for each group of factions. A faction in none of them never gets this level
     * @param adds   on top of the levels below it
     */
    public record Level(int number, @Nullable String name, List<Neighbours> needs, List<EffectLine> adds) {}

    /**
     * @param of           the District that counts; empty means any
     * @param notConfirmed the District says what it needs, but the next level does not say that these factions can have it
     */
    public record Neighbours(int amount, Optional<Ref> of, List<Ref> onlyFor, boolean notConfirmed) {}
}
