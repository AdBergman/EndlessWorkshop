package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import org.jspecify.annotations.Nullable;

/**
 * What a {@code [Token]} in the game's texts stands for.
 *
 * @param print what to do with it: word, nothing or asWritten. Anything else marks a text that is not for players
 * @param word  the word for its icon
 * @param forms the single words, in lower case, that say the same
 */
record Token(String token, String print, @Nullable String word, Set<String> forms) {

    Token {
        if (print.equals("word") && word == null) {
            throw new IllegalArgumentException("is printed as a word, and there is no word");
        }
    }

    private record Row(String token, String print, @Nullable String word, String forms) {}

    static Map<String, Token> read(Export export) {
        export.sql("SELECT token FROM tokens WHERE print = 'unknown'").query(String.class).stream()
                .forEach(token -> export.bad().report("Atelier does not say yet how to print [" + token + "], so its texts are not shown."));
        return export.sql("SELECT token, print, word, lower(forms) AS forms FROM tokens").query(Row.class).stream()
                .flatMap(row -> export.bad().leaveOutIfBad("[" + row.token + "]", "words", () -> new Token(row.token, row.print, row.word,
                        Set.copyOf(List.of(Json.read(row.forms, String[].class))))).stream())
                .collect(toMap(Token::token, Function.identity()));
    }
}
