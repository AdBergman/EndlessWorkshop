package ewshop.domain;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Which unit comes from which.
 *
 * @param parents the unit before each evolved one
 */
public record Evolution(Map<String, String> parents) {

    /** Steps back to the first form. The level that the game gives a unit is something else: a first form can have any level. */
    public int tier(String unit) {
        return forms(unit).size() - 1;
    }

    /** The unit, the one it comes from, and so on back to the first form. */
    public List<String> forms(String unit) {
        List<String> forms = new ArrayList<>();
        for (String form = unit; form != null; form = parents.get(form)) {
            if (forms.contains(form)) {
                throw new IllegalArgumentException("Its evolution goes round in a circle at " + form);
            }
            forms.add(form);
        }
        return forms;
    }
}
