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
    private static final Pattern ONE = Pattern.compile("(?i)\\bone\\b");
    /** Where it happens, or when. A line can say something else about the same place. */
    private static final Pattern PLACE = Pattern.compile("(?<=\\S) (?:on|per|if) .*");
    /** For "-100% Food consumption" the game says that they do not consume Food, and for "+1000 attachable Territory" that nothing limits them. */
    private static final Pattern NONE_OR_ANY_NUMBER = Pattern.compile("^(-100%|\\+1000 ).*|.*×0(?!\\.).*");

    private LineComparison() {}

    static boolean isSaid(EffectLine effect, List<EffectLine> lines) {
        String words = effect.words();
        Set<String> about = wordsOf(PLACE.matcher(words).replaceFirst(""));
        Set<String> numbers = found(NUMBER, words);
        boolean isAnAmount = !numbers.isEmpty() && !NONE_OR_ANY_NUMBER.matcher(words).matches();
        return lines.stream().map(line -> line.words() + " " + line.really().map(Amount::amount).orElse("")).anyMatch(line -> line.contains(words)
                || !Collections.disjoint(wordsOf(line), about.isEmpty() ? wordsOf(words) : about)
                && !(isAnAmount && Collections.disjoint(found(NUMBER, line), numbers)));
    }

    /** "Corpses" and "Corpse" are the same. */
    private static Set<String> wordsOf(String text) {
        return found(WORD, text.toLowerCase()).stream().map(word -> word.replaceFirst("s$", "")).collect(toSet());
    }

    private static Set<String> found(Pattern pattern, String text) {
        return pattern.matcher(ONE.matcher(text).replaceAll("1")).results().map(found -> found.group()).collect(toSet());
    }
}
