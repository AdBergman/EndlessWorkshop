package ewshop.gamefile;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** The game puts its names behind a number as they are: "Have 4 Pacified Village in your Empire". */
final class CountedNames {
    /** What can be counted, of all that stands there. Another word stays as it is: "17 Empire Population", "11 Hero Level". */
    private static final Pattern COUNTABLE =
            Pattern.compile(".*\\b(Burrow|Collectible|Curiosity|District|Extractor|House|Improvement|Stalwart|Unit|Village)");
    private static final Pattern NUMBER_OF = Pattern.compile("[Nn]umber of (?=.)");
    /** "3 [Population] Population with Divine Population" says it twice. */
    private static final String POPULATION_WITH = "(?<=\\d )(?:\\[Population] Population|Population Unit) with (?=%s)";

    private CountedNames() {}

    static String plural(String thing) {
        return thing.matches(".*[^aeiou]y") ? thing.replaceFirst("y$", "ies") : thing + "s";
    }

    private static String singular(String things) {
        return things.endsWith("ies") ? things.replaceFirst("ies$", "y") : things.replaceFirst("s$", "");
    }

    /** @param names those that the sentence has from elsewhere. What the game has written out itself stays as it is */
    static String in(String sentence, List<String> names) {
        String words = sentence;
        for (String name : names) {
            if (NUMBER_OF.matcher(name).lookingAt()) {
                String things = NUMBER_OF.matcher(name).replaceFirst("");
                words = words.replaceAll("(?<!\\d)1 " + Pattern.quote(name), Matcher.quoteReplacement("1 " + singular(things)))
                        .replaceAll("(?<=\\d )" + Pattern.quote(name), Matcher.quoteReplacement(things));
            } else if (name.endsWith(" Population")) {
                words = words.replaceAll(POPULATION_WITH.formatted(Pattern.quote(name)), "");
            } else if (COUNTABLE.matcher(name).matches()) {
                words = counted(words, name);
            }
        }
        // Where the tiles are is said twice too.
        return words.replaceAll("(Tiles) (in your Territories) (with .+) in Empire", "$1 $3 $2").replace(" in Empire", " in your Empire");
    }

    private static String counted(String sentence, String name) {
        String here = Pattern.quote(name) + "(?!\\w)";
        // "2 Improvement with Food-related Improvement" says it twice.
        String once = sentence.replaceAll("(?<=\\d )(?:District|Improvement) with (?=" + here + ")", "");
        return once.replaceAll("(?<!\\w)((?!1 )[\\d,]+ |\\d of your )" + here, "$1" + Matcher.quoteReplacement(plural(name)));
    }
}
