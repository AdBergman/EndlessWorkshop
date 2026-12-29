package ewshop.application.search;

import java.util.Comparator;
import java.util.List;

/** A name with its level apart, so that Slowed II stands before Slowed V. Of names the short ones come first: they say little else. */
record Leveled(String name, int level) implements Comparable<Leveled> {
    private static final List<String> LEVELS = List.of("I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X");
    private static final Comparator<Leveled> SHORT_ONES_FIRST =
            Comparator.comparing((Leveled one) -> one.name.length()).thenComparing(Leveled::name).thenComparing(Leveled::level);

    static Leveled of(String name) {
        int space = name.lastIndexOf(' ');
        int level = LEVELS.indexOf(name.substring(space + 1));
        return space < 0 || level < 0 ? new Leveled(name, -1) : new Leveled(name.substring(0, space), level);
    }

    @Override
    public int compareTo(Leveled other) {
        return SHORT_ONES_FIRST.compare(this, other);
    }
}
