package ewshop.domain.codex;

import ewshop.domain.CamelCase;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * What one thing has to do with another, as far as a field of the game file means it. That something names another thing is no relation.
 *
 * @param of        the thing that somebody has, that something gives or takes away
 * @param by        who has it, gives it or takes it away
 * @param answer    of the player, in a quest or an event; empty where nothing is asked
 * @param stance    only in this attitude of the empire, by its name
 * @param when      of a treaty; empty for everything else
 * @param reaches   who gets a status in a battle
 * @param lasts     how long a status stays that a battle brings
 * @param turns     how long it stays otherwise; empty where the status itself says it
 * @param forGood   it stays until something takes it away, whatever the status itself says
 * @param notAlways it can also not come: by chance, or because more must hold
 * @param words     how it asks for it, in the words of the export: "If the target has the status Damaged". Empty where the file has none
 */
@Builder(toBuilder = true)
public record Relation(Ref of, Way way, Ref by, Optional<String> answer, Optional<String> stance, Optional<When> when, List<Reach> reaches,
                       Optional<Lasts> lasts, Optional<Integer> turns, boolean forGood, boolean notAlways, Optional<String> words) {

    public enum Way {
        HAS,
        GIVES,
        /** Only to more units, from one that has it already. */
        SPREADS,
        TAKES_AWAY,
        /** It cannot be had or done without. */
        NEEDS,
        /** It cannot be had or done with it. */
        NOT_WITH,
        /** Whether it is there makes a difference: a condition, a task or an amount is about it. */
        ASKS_FOR
    }

    public enum When {
        SIGNED,
        CANCELLED;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /** Whom it reaches. {@code IT} is the unit with the ability, and allies are always those of the unit that the word names. */
    public enum Reach {
        ITSELF,
        ALLIES,
        ENEMIES,
        ALLIES_BESIDE_IT,
        ENEMIES_BESIDE_IT,
        ATTACKER,
        TARGET,
        ALLIES_OF_TARGET,
        ENEMIES_OF_TARGET,
        ALLIES_BESIDE_TARGET,
        ENEMIES_BESIDE_TARGET,
        /** The enemies beside it when it defends. Its attack reaches somebody else. */
        ENEMIES_BESIDE_DEFENDER,
        /** Everybody beside the empty Tile to which the unit teleports. */
        BESIDE_NEW_TILE;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    public enum Lasts {
        /** For this Battle Round. */
        ROUND,
        /** Until the Battle ends or something takes it away. */
        BATTLE;

        /** The word for it in answers and in the export. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    public static Relation of(Ref of, Way way, Ref by) {
        return start(of, way, by).build();
    }

    public static RelationBuilder start(Ref of, Way way, Ref by) {
        return builder().of(of).way(way).by(by).answer(Optional.empty()).stance(Optional.empty()).when(Optional.empty()).reaches(List.of())
                .lasts(Optional.empty()).turns(Optional.empty()).words(Optional.empty());
    }
}
