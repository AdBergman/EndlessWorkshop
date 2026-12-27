package ewshop.atelier;

import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Collects the pieces of one text. Neighbours that look the same become one piece, and a mark that is left out leaves no double space.
 * The game writes "+20[Flame][Coin]", where the icons keep the words apart. Written out they need spaces.
 */
final class PieceWriter {
    private static final Pattern SPACES = Pattern.compile("[ \\u00a0]{2,}");
    private static final Pattern SPACES_AT_THE_START = Pattern.compile("^[ \\u00a0]+");
    private static final Pattern SPACES_AT_THE_END = Pattern.compile("[\\s\\u00a0]+$");
    private static final Pattern TOUCHING_WORDS = Pattern.compile("[\\p{L}\\d]\\|[\\p{L}\\d]");

    private final List<Piece> pieces = new ArrayList<>();
    private Optional<Ref> link = Optional.empty();
    private boolean atNewWord;
    private boolean bold;
    private boolean italic;

    void link(Optional<Ref> link) {
        this.link = link;
    }

    void bold(boolean bold) {
        this.bold = bold;
    }

    void italic(boolean italic) {
        this.italic = italic;
    }

    /** What comes next does not continue the word before it. */
    void newWord() {
        atNewWord = true;
    }

    void icon(String icon, String word) {
        if (word.isEmpty()) {
            pieces.add(piece(word, Optional.of(icon)));
            return;
        }
        newWord();
        separateFrom(word);
        pieces.add(piece(word, Optional.of(icon)));
        newWord();
    }

    void text(String text) {
        String tidy = SPACES.matcher(text).replaceAll(" ");
        if (endsWithSpace()) {
            tidy = SPACES_AT_THE_START.matcher(tidy).replaceFirst("");
        }
        if (tidy.isEmpty()) {
            return;
        }
        separateFrom(tidy);
        if (!pieces.isEmpty() && looksTheSame(pieces.getLast())) {
            Piece last = pieces.removeLast();
            pieces.add(piece(last.text().orElse("") + tidy, last.icon()));
        } else {
            pieces.add(piece(tidy, Optional.empty()));
        }
    }

    private void separateFrom(String next) {
        String before = pieces.isEmpty() ? "" : pieces.getLast().text().orElse("");
        if (atNewWord && TOUCHING_WORDS.matcher(before + "|" + next).find()) {
            Piece last = pieces.removeLast();
            pieces.add(new Piece(Optional.of(before + " "), last.icon(), last.link(), last.bold(), last.italic()));
        }
        atNewWord = false;
    }

    List<Piece> done() {
        while (!pieces.isEmpty() && endsWithSpace()) {
            Piece last = pieces.removeLast();
            String text = SPACES_AT_THE_END.matcher(last.text().orElseThrow()).replaceFirst("");
            if (!text.isEmpty() || last.icon().isPresent()) {
                pieces.add(new Piece(Optional.of(text).filter(left -> !left.isEmpty()), last.icon(), last.link(), last.bold(), last.italic()));
            }
        }
        return List.copyOf(pieces);
    }

    private Piece piece(String text, Optional<String> icon) {
        return new Piece(Optional.of(text).filter(some -> !some.isEmpty()), icon, link, bold, italic);
    }

    private boolean looksTheSame(Piece last) {
        return last.link().equals(link) && last.bold() == bold && last.italic() == italic;
    }

    /** The start of the text counts as one. */
    private boolean endsWithSpace() {
        if (pieces.isEmpty()) {
            return true;
        }
        String text = pieces.getLast().text().orElse("");
        return !text.isEmpty() && " \u00a0\n".indexOf(text.charAt(text.length() - 1)) >= 0;
    }
}
