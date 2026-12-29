package ewshop.domain.codex;

import ewshop.domain.CamelCase;
import java.util.Optional;
import lombok.With;

/**
 * A number as the game's file has it: 0.2 where the words say 20%.
 *
 * @param what  the name in the file of what it changes, or what it is the price or the amount of
 * @param value a number, or a rule with the names of the file in it: "0.02 × VeterancyLevel"
 * @param in    another record that has the number, where the name of that one says when it counts: of what a building adds beside a River
 */
@With
public record FileValue(String what, How how, String value, Optional<String> in) {

    public static FileValue of(String what, How how, String value) {
        return new FileValue(what, how, value, Optional.empty());
    }

    public enum How {
        ADDS,
        SUBTRACTS,
        MULTIPLIES,
        DIVIDES,
        /** 0.2 of what is there comes on top. */
        ADDS_A_SHARE,
        SETS,
        /** Unless it is more already. */
        AT_LEAST,
        /** Unless it is less already. */
        AT_MOST;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
