package ewshop.domain;

import java.util.List;
import java.util.Optional;

/**
 * A place where the game gives loot.
 *
 * @param dangerLevel of a Fortress
 * @param against     after a battle: the factions whose armies leave it
 * @param names       of what has no page: Curiosities, Fortresses, and armies of no faction that a player can meet
 */
public record LootPlace(Where where, Optional<Integer> dangerLevel, List<Ref> against, List<String> names) {

    public enum Where {
        BATTLE,
        CURIOSITY,
        FORTRESS,
        /** A Curiosity that only a quest or a story event puts on the map. */
        QUEST_CURIOSITY;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
