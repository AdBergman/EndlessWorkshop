package ewshop.atelier;

import static java.util.stream.Collectors.toSet;

import ewshop.core.EffectLine;
import ewshop.core.EffectLine.Amount;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Whether the lines of a trait say what an effect behind it does. The game's people write the lines by hand: mostly in other words than the
 * effect has, and sometimes they leave one out.
 */
final class LineComparison {
    /** One with more than three letters. A shorter one, such as "of", stands everywhere. */
    private static final Pattern WORD = Pattern.compile("\\p{L}{4,}");
    private static final Pattern NUMBER = Pattern.compile("\\d+(?:\\.\\d+)?");
    /** Where it happens, or when. A line can say something else about the same place. */
    private static final Pattern PLACE = Pattern.compile("(?<=\\S) (?:on|per|if) .*");
    /** For "-100% Food consumption" the game says that they do not consume Food. */
    private static final Pattern NOTHING_IS_LEFT = Pattern.compile("^-100%.*|.*×0(?!\\.).*");

    private LineComparison() {}

    /** @param isRule the game has no words for this effect, so only an amount tells that a line is about the same */
    static boolean isSaid(EffectLine effect, boolean isRule, List<EffectLine> lines) {
        String words = effect.words();
        Set<String> about = wordsOf(PLACE.matcher(words).replaceFirst(""));
        Set<String> numbers = found(NUMBER, words);
        boolean isAnAmount = (isRule || effect.change().isPresent()) && !numbers.isEmpty() && !NOTHING_IS_LEFT.matcher(words).matches();
        return lines.stream().map(line -> line.words() + " " + line.really().map(Amount::amount).orElse("")).anyMatch(line -> line.contains(words)
                || !Collections.disjoint(wordsOf(line), about.isEmpty() ? wordsOf(words) : about)
                && !(isAnAmount && Collections.disjoint(found(NUMBER, line), numbers)));
    }

    /** "Corpses" and "Corpse" are the same. */
    private static Set<String> wordsOf(String text) {
        return found(WORD, text.toLowerCase()).stream().map(word -> word.replaceFirst("s$", "")).collect(toSet());
    }

    private static Set<String> found(Pattern pattern, String text) {
        return pattern.matcher(text).results().map(found -> found.group()).collect(toSet());
    }
}
