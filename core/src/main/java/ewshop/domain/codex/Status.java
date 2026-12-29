package ewshop.domain.codex;

import ewshop.domain.CamelCase;
import ewshop.domain.Ref;
import ewshop.domain.codex.Relation.Reach;
import java.util.List;
import java.util.Optional;

/**
 * What the game file says about a status beside its lines.
 *
 * @param inBattle      it only exists in a battle
 * @param good          for whoever has it, as a whole: some of its lines can be bad, and the other way round
 * @param turns         that it stays; empty when it does not count turns
 * @param forGood       it stays until something takes it away
 * @param ends          rules of the battle that end it earlier
 * @param setByTheGame  a rule of the game brings it, and no thing that a player can look up
 * @param fromMonsoons  a Monsoon gives it to the armies of Minor Factions
 * @param noEffectWhile whoever has one of these gets nothing from this one, such as from Slowed I beside Slowed II
 * @param immuneWith    the same for a bad status and a good one that keeps it off
 */
public record Status(On on, boolean inBattle, boolean good, Optional<Integer> turns, boolean forGood,
                     Optional<List<End>> ends, boolean setByTheGame, boolean fromMonsoons, Optional<List<Ref>> noEffectWhile,
                     Optional<List<Ref>> immuneWith) {

    /** Who can have it. */
    public enum On {
        ARMY,
        EMPIRE,
        /** The Haven of a partner. */
        HAVEN,
        HERO,
        OBSERVATORY,
        POPULATION,
        /** What another empire thinks of one. */
        PUBLIC_OPINION,
        /** A City or a Camp. */
        SETTLEMENT,
        TERRITORY,
        UNIT;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * @param when   such as "at the end of the round"
     * @param onlyIf all of this must hold
     * @param on     whom "this Unit" in these words means: with {@code ITSELF} the one that has the status, otherwise the one that acts on it
     */
    public record End(String when, List<String> onlyIf, Reach on) {}
}
