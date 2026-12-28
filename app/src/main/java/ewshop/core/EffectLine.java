package ewshop.core;

import static java.util.stream.Collectors.joining;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * One line of what a thing does.
 *
 * @param text   what the game's tooltip says
 * @param under  it belongs under the line before it, such as "When it burns:"
 * @param really only where the tooltip is wrong: the whole amount by the game's rules. The text then holds everything that the tooltip says
 *               about this amount, also when it needs several lines for it
 */
public record EffectLine(List<Piece> text, boolean under, Optional<Amount> really) {

    /**
     * @param of     what it is an amount of, such as Shield. Empty for a whole sentence, "Defense reduces the damage"
     * @param amount with its unit, such as "8 per Determination + 4 per Might" or "3% per Intuition"
     */
    public record Amount(Optional<String> of, String amount) {}

    /** For lines that were cut off: a heading says nothing without what stood under it. */
    public static List<EffectLine> withoutHeadingAtTheEnd(List<EffectLine> lines) {
        int count = lines.size();
        while (count > 0 && lines.get(count - 1).endsWithColon()) {
            count--;
        }
        return lines.subList(0, count);
    }

    /** The same line says something new under another heading: a trait can give the same to a City Hall and to a Ministry. */
    public static List<EffectLine> withoutRepeats(List<EffectLine> lines) {
        var byHeading = new LinkedHashMap<Optional<EffectLine>, Set<EffectLine>>();
        Optional<EffectLine> heading = Optional.empty();
        for (EffectLine line : lines) {
            if (line.endsWithColon()) {
                heading = Optional.of(line);
            }
            byHeading.computeIfAbsent(heading, _ -> new LinkedHashSet<>()).add(line);
        }
        return byHeading.values().stream().flatMap(Set::stream).toList();
    }

    public EffectLine notUnder() {
        return new EffectLine(text, false, really);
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
