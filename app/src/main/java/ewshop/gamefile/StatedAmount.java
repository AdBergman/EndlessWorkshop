package ewshop.gamefile;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * What a line of a tooltip says in numbers: "Loses 10 Damage", "+2 Food per District Level", "Maximizes Defense to 100%". The lines are written
 * by hand, and the game does what the effects behind them say, "-5 Damage".
 *
 * @param how  what happens to the number of the game
 * @param what the number of the game, and where: "Food per District Level on City Hall"
 */
record StatedAmount(How how, BigDecimal amount, boolean percent, String what) {
    private static final Pattern CHANGE = Pattern.compile("(?:(Adds?|Gains?|\\+)|(Loses|Reduces|-))? ?(\\d+(?:\\.\\d+)?)(%?) (?:extra )?(.+)");
    private static final String PER = " per ";
    private static final Pattern FIXED = Pattern.compile("(?:Maximizes|Minimizes|Sets) (.+) to (\\d+(?:\\.\\d+)?)(%?)");

    enum How {ADDS, TAKES, SETS}

    /** Empty for a line without an amount, or with other words around it. */
    static Optional<StatedAmount> in(String words) {
        Matcher change = CHANGE.matcher(words);
        if (change.matches()) {
            How how = change.group(2) == null ? How.ADDS : How.TAKES;
            return Optional.of(new StatedAmount(how, new BigDecimal(change.group(3)), !change.group(4).isEmpty(), change.group(5)));
        }
        Matcher fixed = FIXED.matcher(words);
        return fixed.matches()
                ? Optional.of(new StatedAmount(How.SETS, new BigDecimal(fixed.group(2)), !fixed.group(3).isEmpty(), fixed.group(1)))
                : Optional.empty();
    }

    /** A line leaves out where the effect happens when the heading above has said it, and says "per Cities" where the effect says "on Cities". */
    boolean isAbout(StatedAmount effect) {
        return withPer(effect.what).startsWith(withPer(what));
    }

    private static String withPer(String what) {
        return what.replace(" on ", PER);
    }

    /** The same amount of the same, but "per" something else. */
    boolean countsOtherThingsThan(StatedAmount effect) {
        String[] own = what.split(PER, 2);
        return own.length == 2 && !isAbout(effect) && effect.what.startsWith(own[0] + PER) && hasTheAmountOf(effect);
    }

    boolean isTheSameAs(StatedAmount effect) {
        return isAbout(effect) && hasTheAmountOf(effect);
    }

    private boolean hasTheAmountOf(StatedAmount effect) {
        return how == effect.how && percent == effect.percent && amount.compareTo(effect.amount) == 0;
    }
}
