package ewshop.core;

import java.util.Locale;
import java.util.regex.Pattern;

/** The words of our enums as the browser knows them. */
final class CamelCase {
    private static final Pattern NEXT_WORD = Pattern.compile("_(.)");

    private CamelCase() {}

    static String of(Enum<?> constant) {
        return NEXT_WORD.matcher(constant.name().toLowerCase(Locale.ROOT)).replaceAll(letter -> letter.group(1).toUpperCase(Locale.ROOT));
    }
}
