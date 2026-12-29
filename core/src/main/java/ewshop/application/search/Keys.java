package ewshop.application.search;

import static java.util.Comparator.comparingInt;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * The game's own keys of everything that can be found, for who makes mods. A part of one is enough, and only its letters and digits count:
 * "kin of sheredyn archer" is in Unit_KinOfSheredyn_Archer too.
 */
final class Keys {
    private static final Pattern NO_LETTER = Pattern.compile("[^\\p{L}\\p{N}]+");
    /** "TeamPlayer" or "Heron_2". A player does not write like that. */
    private static final Pattern LIKE_A_KEY = Pattern.compile("\\S*(_|\\p{Ll}\\p{Lu})\\S*");
    /** Two are in nearly every key. */
    private static final int FEWEST_LETTERS = 3;

    private record Key(String letters, Entry entry) {}

    private final List<Key> all;

    Keys(Stream<Entry> entries) {
        all = entries.map(entry -> new Key(lettersOf(entry.ref().key()), entry)).sorted(comparingInt(key -> key.letters.length())).toList();
    }

    static boolean isLikeOne(String typed) {
        return LIKE_A_KEY.matcher(typed.strip()).matches();
    }

    /** The whole key first, then the short ones: of those the part is more. */
    List<Match> with(String typed) {
        String part = lettersOf(typed);
        if (part.length() < FEWEST_LETTERS) {
            return List.of();
        }
        return all.stream().filter(key -> key.letters.contains(part)).map(key -> Match.of(key.entry, Match.Fit.KEY)).toList();
    }

    private static String lettersOf(String text) {
        return NO_LETTER.matcher(text).replaceAll("").toLowerCase(Locale.ROOT);
    }
}
