package ewshop.core.faction;

import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.faction.FactionAction.Price;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * What holds for every minor faction, and so stands once.
 *
 * @param rebuilding   what a City pays to rebuild a destroyed village, which pacifies it too. Null when the game file does not say
 * @param cannotBribe  the factions with a trait that shuts this way to them. Here an empty list means none
 * @param cannotParley the same for the quest that pacifies the villages
 * @param freeBribe    what the game says where a bribe costs nothing. Empty when it says nothing
 */
public record WinningOver(List<Slots> protectorateSlots, @Nullable Price rebuilding, List<Ref> cannotBribe, List<Ref> cannotParley,
                          Optional<List<Piece>> freeBribe) {

    /**
     * A minor faction that joins takes one slot.
     *
     * @param by      empty for those that an empire begins with
     * @param onlyFor the factions that get them this way; an empty list means all of them
     */
    public record Slots(int amount, Optional<Ref> by, Optional<Integer> era, List<Ref> onlyFor) {}

    /**
     * What makes a price higher or lower.
     *
     * @param times   0.75 is 25% less, and 0 is free
     * @param onlyFor the factions that can have it; an empty list means all of them
     */
    public record Change(BigDecimal times, Ref by, Optional<Integer> era, List<Ref> onlyFor) {}
}
