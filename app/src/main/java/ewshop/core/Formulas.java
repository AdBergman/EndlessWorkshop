package ewshop.core;

import static java.util.stream.Collectors.joining;

import ewshop.core.EffectLine.Change;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Says in a sentence what the game counts with a formula. The line keeps the formula for whoever wants to count. */
final class Formulas {
    /** "Food ×(1 - corrupted District ÷ (the larger of 1 and 2 × District))". */
    private static final Pattern SHARE = Pattern.compile(
            "^.+? (?<formula>×\\(1 (?<sign>[+-]) (?<which>.+) (?<whole>\\S+) ÷ \\(the larger of 1 and (?<times>[\\d.]+) × \\k<whole>\\)\\))$");
    /** "-(5 - what lessens this loss) Approval per Native Population". */
    private static final Pattern LOSS = Pattern.compile("^-\\((?<most>\\d+) - what lessens this loss\\)\\s*");
    private static final Pattern SPACES = Pattern.compile("[\\s\\u00a0]+");
    private static final String START = "×(";

    private Formulas() {}

    /** One sentence for all lines that have the same formula, where the first of them stood. */
    static List<EffectLine> asSentences(List<EffectLine> lines) {
        Set<String> said = new LinkedHashSet<>();
        var sentences = new ArrayList<EffectLine>();
        for (EffectLine line : lines) {
            Matcher share = SHARE.matcher(words(line));
            if (!share.find()) {
                sentences.add(LOSS.matcher(words(line)).find() ? line.withText(loss(line.text())).withFormula(formula(words(line))) : line);
            } else if (said.add(share.group("formula"))) {
                List<EffectLine> same = lines.stream().filter(other -> words(other).endsWith(" " + share.group("formula"))).toList();
                sentences.add(line.withText(share(share, same)).withChange(changeOf(same)).withFormula(formula(share.group("formula"))));
            }
        }
        return sentences;
    }

    /** With a real minus sign. */
    private static Optional<String> formula(String words) {
        return Optional.of(words.replace('-', '−'));
    }

    /** The same sign stands before all of them. */
    private static Optional<Change> changeOf(List<EffectLine> lines) {
        List<Change> all = lines.stream().flatMap(line -> line.change().stream()).toList();
        return all.stream().findFirst().map(first -> new Change(first.how(), all.stream().flatMap(one -> one.of().stream()).distinct().toList()));
    }

    static String words(EffectLine line) {
        return SPACES.matcher(line.text().stream().map(piece -> piece.text().orElse("")).collect(joining())).replaceAll(" ").strip();
    }

    /** "Less Food and Dust, the more of the Districts are corrupted: with half of them corrupted, 25% less". */
    private static List<Piece> share(Matcher share, List<EffectLine> lines) {
        boolean isLess = share.group("sign").equals("-");
        String which = share.group("which");
        // Half of all, over so many times all.
        long atHalf = Math.round(50 / Double.parseDouble(share.group("times")));
        var text = new ArrayList<Piece>(List.of(plain(isLess ? "Less " : "More ")));
        for (int index = 0; index < lines.size(); index++) {
            if (index > 0) {
                text.add(plain(index == lines.size() - 1 ? " and " : ", "));
            }
            text.addAll(nameOf(lines.get(index).text()));
        }
        text.add(plain(", the more of the %ss are %s: with half of them %s, %d%% %s".formatted(share.group("whole"), which, which, atHalf, isLess ? "less" : "more")));
        return text;
    }

    /** What stands before the formula. */
    private static List<Piece> nameOf(List<Piece> text) {
        var name = new ArrayList<Piece>();
        for (Piece piece : text) {
            String words = piece.text().orElse("");
            int end = words.indexOf(START);
            String before = SPACES.matcher(end < 0 ? words : words.substring(0, end)).replaceAll(" ").strip();
            if (piece.icon().isPresent()) {
                // As the game writes it, so that the icon does not stick to the word.
                name.add(withText(piece, "\u00a0" + before));
            } else if (!before.isEmpty()) {
                name.add(withText(piece, before));
            }
            if (end >= 0) {
                break;
            }
        }
        return name;
    }

    /** "Takes up to 5 Approval per Native Population, and less where something lessens this loss". */
    private static List<Piece> loss(List<Piece> text) {
        var sentence = new ArrayList<Piece>();
        text.forEach(piece -> sentence.add(withText(piece, LOSS.matcher(piece.text().orElse("")).replaceFirst("Takes up to ${most} "))));
        sentence.add(plain(", and less where something lessens this loss"));
        return sentence;
    }

    static Piece withText(Piece piece, String text) {
        return new Piece(Optional.of(text), piece.icon(), piece.link(), piece.bold(), piece.italic());
    }

    private static Piece plain(String text) {
        return new Piece(Optional.of(text), Optional.empty(), Optional.empty(), false, false);
    }
}
