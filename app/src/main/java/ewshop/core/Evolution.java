package ewshop.core;

import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * Which unit comes from which.
 *
 * @param parents the unit before each evolved one
 */
public record Evolution(Map<String, String> parents) {

    /** Steps back to the first form. The level that the game gives a unit is something else: a first form can have any level. */
    public int tier(String unit) {
        Set<String> seen = new HashSet<>();
        for (String form = unit; form != null; form = parents.get(form)) {
            if (!seen.add(form)) {
                throw new IllegalArgumentException("Its evolution goes round in a circle at " + form);
            }
        }
        return seen.size() - 1;
    }
}
