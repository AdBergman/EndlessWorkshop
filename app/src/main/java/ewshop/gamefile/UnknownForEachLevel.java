package ewshop.gamefile;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * "+(level of the District × Population slots for each level) Population slot on Population Vocations". The file never says how many slots
 * that are for each level, so a sentence says as much as is known. The line keeps the formula. The words are Atelier's: as soon as it writes them
 * in another way, the formula itself stands on the page, and the reader of the lines reports it.
 */
final class UnknownForEachLevel {
    private static final Pattern FORMULA = Pattern.compile("^(?<formula>\\+\\(level of the District × (?<what>[^()\\d]+) for each level\\)) "
            + "(?<icon>\\[\\w+] )?(?<one>.+?)(?<where> on .+)?$");
    private static final String SENTENCE = "${icon}${what}${where}, more with each <a=GameDistrictLevel>District Level</a>; how many is not known";

    private UnknownForEachLevel() {}

    /** Any other line stays as it is. */
    static String asSentence(String line) {
        return FORMULA.matcher(line).replaceFirst(SENTENCE);
    }

    static Optional<String> formulaOf(String line) {
        return Optional.of(FORMULA.matcher(line)).filter(Matcher::matches).map(found -> found.group("formula"));
    }

    /** "More Population slots, how many is not known", for the second level and those above it. */
    static Optional<List<Piece>> atHigherLevels(EffectLine line) {
        return line.formula().map(formula -> FORMULA.matcher(formula + " any")).filter(Matcher::matches)
                .map(found -> List.of(plain("More "), plain("\u00a0" + found.group("what")).withIcon(line.text().getFirst().icon()),
                        plain(", how many is not known")));
    }

    private static Piece plain(String text) {
        return new Piece(Optional.of(text), Optional.empty(), Optional.empty(), false, false);
    }
}
