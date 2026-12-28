package ewshop.encyclopedia;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** How the site writes the numbers of a unit and of a hero. */
final class FightNumbers {
    private FightNumbers() {}

    /** "45–55". */
    static String damage(int lowest, int highest) {
        return lowest == highest ? String.valueOf(lowest) : lowest + "–" + highest;
    }

    /** @param chance a fraction: 0.05 is "5%" */
    static String critical(double chance) {
        return chance == 0 ? "None" : BigDecimal.valueOf(chance).movePointRight(2).setScale(1, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString() + "%";
    }
}
