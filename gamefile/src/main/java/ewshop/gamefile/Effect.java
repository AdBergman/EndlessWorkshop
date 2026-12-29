package ewshop.gamefile;

import java.math.BigDecimal;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * What a quest or an event brings, in the words of the export.
 *
 * @param shown     the game's window shows it
 * @param armyOf    whose army it is that comes
 * @param openUnits how many units of the army the game picks itself
 * @param when      of a hidden one: at the start or at the end of a task
 * @param notice    of a hidden one: the game tells the player after all
 */
record Effect(String effect, Boolean shown, @Nullable Amount amount, @Nullable Amount level, List<Named> records, @Nullable Target on,
              @Nullable Integer turns, @Nullable Boolean permanent, @Nullable String armyOf, @Nullable Boolean oneOf, @Nullable Integer openUnits,
              @Nullable OnlyIf onlyIf, @Nullable String when, @Nullable Boolean notice) {

    /** @param share the value is a part of 1 */
    record Amount(@Nullable BigDecimal value, @Nullable Boolean share, @Nullable String formula, @Nullable String words) {}

    record Named(String field, String key) {}

    /** @param nothing the game finds nothing that it could reach, and leaves it out */
    record Target(String plain, @Nullable Boolean nothing) {}

    record OnlyIf(@Nullable String plain, List<NeededTrait> traits) {}

    /** @param factions that begin with it */
    record NeededTrait(String trait, Boolean has, List<String> factions) {}

    /** For one that comes from an event that the player does not see. */
    Effect hiddenAnd(@Nullable OnlyIf condition) {
        return new Effect(effect, false, amount, level, records, on, turns, permanent, armyOf, oneOf, openUnits, condition,
                when, notice);
    }

    boolean reachesNothing() {
        return on != null && Boolean.TRUE.equals(on.nothing);
    }

    /** One quest of the game gives a trait only to an empire that has the same trait already. So nobody gets anything new. */
    boolean isOnlyForThoseWhoHaveIt() {
        return onlyIf != null && onlyIf.traits.stream().filter(NeededTrait::has)
                .anyMatch(needed -> records.stream().anyMatch(record -> record.key.equals(needed.trait)));
    }
}
