package ewshop.gamefile;

import static java.util.stream.Collectors.joining;

import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;

/**
 * Makes the game's texts ready to print. They hold icons as {@code [Damage]}, links as {@code <a=Key>}, {@code <b>}, {@code <i>} and colours.
 * What to do with an icon is in the export's own manual, under "tokens".
 */
final class RichText {
    private static final Pattern MARK = Pattern.compile("</?(?<tag>[abci])(=(?<key>[^>]*))?>|\\[(?<token>[^\\[\\]]+)]");
    private static final Pattern TAG = Pattern.compile("</?[abci](=[^>]*)?>");
    private static final Pattern HOLE = Pattern.compile("\\{[^}]*}");
    private static final Pattern END_OF_PHRASE = Pattern.compile("[\\[\\].,;:!?()\\n]");
    private static final Pattern BETWEEN_WORDS = Pattern.compile("[\\s\\-'’\\u00a0]+");
    private static final Pattern SPACES = Pattern.compile("[ \\u00a0]{2,}");
    /** "When attacking a Infantry Unit": a few of the game's texts have the wrong one. "A one-time event" is right. */
    private static final Pattern WRONG_ARTICLE =
            Pattern.compile("\\b([Aa]) (?=(?:<[^>]*>)*(?!one\\b|once\\b|[Ee]u)[AEIOaeio]\\p{L})");
    private static final int WORDS_BEHIND_AN_ICON = 4;
    /** "Farms Districts", but not "District Upkeep", and not "Districts" alone. */
    private static final Pattern KIND_OF_DISTRICT = Pattern.compile("[\\s\\u00a0]*(\\p{Lu}[\\p{L}'’]*[\\s\\u00a0]+)+Districts?\\b");

    private final Map<String, Token> tokens;
    private final Map<String, Ref> linkable;

    /** @param linkable what a link in a text can lead to, by key. A link to anything else becomes plain text */
    RichText(Map<String, Token> tokens, Map<String, Ref> linkable) {
        this.tokens = tokens;
        this.linkable = linkable;
    }

    /** @return empty for a missing text, for a draft of the developers, and for one with a hole that only the running game fills */
    Optional<List<Piece>> read(@Nullable String written) {
        if (written == null || HOLE.matcher(written).find() || isDraft(written)) {
            return Optional.empty();
        }
        // The name first: the article has to fit it.
        String text = WRONG_ARTICLE.matcher(ByHand.withTitles(written, linkable)).replaceAll("$1n ");
        var pieces = new PieceWriter();
        Matcher mark = MARK.matcher(text);
        int position = 0;
        while (mark.find(position)) {
            pieces.text(text.substring(position, mark.start()));
            position = mark.group("tag") != null ? tag(mark, pieces) : token(mark, text, pieces);
        }
        pieces.text(text.substring(position));
        return Optional.of(pieces.done()).filter(done -> !done.isEmpty());
    }

    /** The same without icons, links and weight, for names. */
    Optional<String> plain(@Nullable String text) {
        return read(text).map(pieces -> pieces.stream().flatMap(piece -> piece.text().stream()).collect(joining()))
                .map(words -> SPACES.matcher(words).replaceAll(" ").strip());
    }

    private boolean isDraft(String text) {
        return MARK.matcher(text).results().map(mark -> mark.group("token"))
                .anyMatch(name -> name != null && !(tokens.get(name) instanceof Token(_, var print, _, _) && isForPlayers(print)));
    }

    private static boolean isForPlayers(String print) {
        return print.equals("word") || print.equals("nothing") || print.equals("asWritten");
    }

    private int tag(Matcher mark, PieceWriter pieces) {
        boolean opens = !mark.group().startsWith("</");
        switch (mark.group("tag")) {
            case "a" -> {
                pieces.link(opens ? Optional.ofNullable(linkable.get(mark.group("key"))) : Optional.empty());
                if (opens) {
                    pieces.newWord();
                }
            }
            case "b" -> pieces.bold(opens);
            case "i" -> pieces.italic(opens);
            default -> {} // a colour
        }
        return mark.end();
    }

    private int token(Matcher mark, String text, PieceWriter pieces) {
        Token token = tokens.get(mark.group("token"));
        switch (token.print()) {
            case "word" -> pieces.icon(token.token(), needsNoWord(token, text, mark) ? "" : token.word());
            case "asWritten" -> {
                pieces.text("[");
                return mark.start() + 1; // tags can stand between the brackets
            }
            default -> {}
        }
        return mark.end();
    }

    /**
     * "+2 [Damage] Damage" needs no second word: one of the four words behind the icon, or the one before it, says it already. And before
     * the name of a kind of District, as in "[Food] Farms Districts", an icon is only a picture.
     */
    private static boolean needsNoWord(Token token, String text, Matcher mark) {
        String phrase = END_OF_PHRASE.split(withoutTags(text.substring(mark.end())), 2)[0];
        if (KIND_OF_DISTRICT.matcher(phrase).lookingAt()) {
            return true;
        }
        String[] behind = words(phrase);
        String[] before = words(withoutTags(text.substring(0, mark.start())));
        return Arrays.stream(behind).limit(WORDS_BEHIND_AN_ICON).anyMatch(token.forms()::contains)
                || before.length > 0 && token.forms().contains(before[before.length - 1]);
    }

    private static String[] words(String text) {
        return Arrays.stream(BETWEEN_WORDS.split(text.toLowerCase(Locale.ROOT))).filter(word -> !word.isEmpty()).toArray(String[]::new);
    }

    private static String withoutTags(String text) {
        return TAG.matcher(text).replaceAll("");
    }
}
