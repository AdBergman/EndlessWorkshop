package ewshop.core.search;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Texts as the search compares them: small letters without accents and signs, and one instead of many, so that "Armies" finds "Army".
 * A space stands before and after every word: a word begins with "dus" where the text contains " dus".
 */
final class Words {
    private static final Pattern ACCENT_OR_APOSTROPHE = Pattern.compile("[\\p{M}'’`]");
    private static final Pattern BETWEEN_WORDS = Pattern.compile("[^\\p{L}\\p{N}%]+");
    private static final Pattern MANY_IES = Pattern.compile("(?<=\\p{L}{2})ies(?= )");
    private static final Pattern MANY_S = Pattern.compile("(?<=\\p{L}{2}[^s ])s(?= )");

    private Words() {}

    static String of(String text) {
        String letters = ACCENT_OR_APOSTROPHE.matcher(Normalizer.normalize(text, Normalizer.Form.NFD)).replaceAll("");
        String words = BETWEEN_WORDS.matcher(" " + letters.toLowerCase(Locale.ROOT) + " ").replaceAll(" ");
        return MANY_S.matcher(MANY_IES.matcher(words).replaceAll("y")).replaceAll("");
    }

    static List<String> each(String words) {
        return Arrays.stream(words.split(" ")).filter(word -> !word.isEmpty()).toList();
    }
}
