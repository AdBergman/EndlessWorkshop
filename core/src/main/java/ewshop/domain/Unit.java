package ewshop.domain;

import java.util.List;
import java.util.Optional;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * @param tier         evolution steps from the first form, which is 0
 * @param range        in tiles; 1 is the tile beside it
 * @param upkeep       Dust per turn
 * @param fromTheStart it can be had before Era 1; then it has no era
 * @param era          the first Era in which it can be had; empty when it does not come with an Era, but from a quest for example
 */
@Builder(toBuilder = true)
public record Unit(Ref ref, Optional<Ref> faction, Ref unitClass, int tier, Optional<Ref> evolvesFrom, @Nullable Combat combat, int range,
                   @Nullable Integer upkeep, boolean fromTheStart, Optional<Integer> era, List<Cost> costs, List<Ref> abilities,
                   List<Source> sources, Optional<List<Piece>> lore) {}
