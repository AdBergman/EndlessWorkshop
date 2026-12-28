package ewshop.core;

import static java.util.stream.Collectors.joining;

import java.util.List;

/**
 * One line of what a thing does.
 *
 * @param under it belongs under the line before it, such as "When it burns:"
 */
public record EffectLine(List<Piece> text, boolean under) {

    /** For lines that were cut off: a heading says nothing without what stood under it. */
    public static List<EffectLine> withoutHeadingAtTheEnd(List<EffectLine> lines) {
        int count = lines.size();
        while (count > 0 && lines.get(count - 1).endsWithColon()) {
            count--;
        }
        return lines.subList(0, count);
    }

    /** Without icons, links and weight. */
    public String words() {
        return words(text);
    }

    public static String words(List<Piece> text) {
        return text.stream().flatMap(piece -> piece.text().stream()).collect(joining()).replaceAll("\\s+", " ").strip();
    }

    private boolean endsWithColon() {
        return text.getLast().text().orElse("").endsWith(":");
    }
}
