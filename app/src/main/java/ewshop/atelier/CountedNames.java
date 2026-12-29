package ewshop.atelier;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** The game puts its names behind a number as they are: "Have 4 Pacified Village in your Empire". */
final class CountedNames {
    /** What can be counted, of all that stands there. Another word stays as it is: "17 Empire Population", "11 Hero Level". */
    private static final Pattern COUNTABLE =
            Pattern.compile(".*\\b(Burrow|Collectible|Curiosity|District|Extractor|House|Improvement|Stalwart|Unit|Village)");
    private static final String NUMBER_OF = "Number of ";

    private CountedNames() {}

    static String plural(String thing) {
        return thing.matches(".*[^aeiou]y") ? thing.replaceFirst("y$", "ies") : thing + "s";
    }

    /** @param names those that the sentence has from elsewhere. What the game has written out itself stays as it is */
    static String in(String sentence, List<String> names) {
        String words = sentence;
        for (String name : names) {
            if (name.startsWith(NUMBER_OF)) {
                words = words.replaceAll("(?<=\\d )" + Pattern.quote(name), Matcher.quoteReplacement(name.substring(NUMBER_OF.length())));
            } else if (COUNTABLE.matcher(name).matches()) {
                words = counted(words, name);
            }
        }
        return words;
    }

    private static String counted(String sentence, String name) {
        String here = Pattern.quote(name) + "(?!\\w)";
        // "2 Improvement with Food-related Improvement" says it twice.
        String once = sentence.replaceAll("(?<=\\d )(?:District|Improvement) with (?=" + here + ")", "");
        return once.replaceAll("(?<!\\w)((?!1 )[\\d,]+ |\\d of your )" + here, "$1" + Matcher.quoteReplacement(plural(name)));
    }
}
