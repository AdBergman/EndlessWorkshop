package ewshop.domain;

import java.util.List;
import java.util.Optional;

/**
 * Something a player may do from now on.
 *
 * @param thing what may be built, or what the action is; empty when it has no page, and then it has a name
 * @param text  what an action or a conversion does. The rest says so on its own page
 */
public record Unlock(Opens opens, Optional<Ref> thing, Optional<String> name, Optional<List<Piece>> text) {

    public enum Opens {
        /** An order for an army or a City. */
        ACTION,
        BUILD,
        /** A City may turn its Industry into something else. */
        CONVERSION,
        /** A unit that the player has may become this one. */
        EVOLUTION;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
