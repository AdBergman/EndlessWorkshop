package ewshop.domain;

import java.util.List;
import java.util.Optional;

/**
 * Most trees have the same name. Type, faction and class tell them apart.
 *
 * @param faction   empty for a tree of a class, and for the heroes of the world, whose faction has no page
 * @param heroClass its name; empty for a tree of a faction
 */
public record SkillTree(Ref ref, Type type, Optional<Ref> faction, Optional<String> heroClass, List<Level> levels) {

    public enum Type {
        CLASS,
        FACTION,
        /** For one class of one faction. */
        SYNERGY;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /** @param level the hero's level that opens these skills */
    public record Level(int level, List<Ref> skills) {}
}
