package ewshop.encyclopedia;

import static java.util.stream.Collectors.joining;

import ewshop.core.EffectLine;
import ewshop.core.EffectLine.Amount;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Prints what the game says, with its links. Icons are left out: their words stand beside them.
 *
 * @param drafts the game has a text about these, and marks it as not finished
 */
record GameWords(Addresses addresses, Set<Ref> drafts) {
    private static final Pattern A_FORMULA = Pattern.compile("[+−×-]\\(");
    private static final Pattern ONLY_A_NAME = Pattern.compile("(?U)\\s*\\p{Lu}\\w+(?: \\p{Lu}\\w+)*\\s*");

    Html text(List<Piece> text) {
        return Html.all(withCommas(text).stream().map(this::piece).toList());
    }

    /** In the game an icon keeps "Food", "Industry" and "Dust" apart. */
    private static List<Piece> withCommas(List<Piece> text) {
        var apart = new ArrayList<Piece>();
        for (int i = 0; i < text.size(); i++) {
            Piece piece = text.get(i);
            boolean besideAnother = i + 1 < text.size() && piece.icon().isPresent() && text.get(i + 1).icon().isPresent();
            Optional<String> name = piece.text().filter(words -> besideAnother && ONLY_A_NAME.matcher(words).matches());
            apart.add(name.map(words -> new Piece(Optional.of(words.stripTrailing() + ", "), piece.icon(), piece.link(), piece.bold(), piece.italic()))
                    .orElse(piece));
        }
        return apart;
    }

    private Html piece(Piece piece) {
        String words = readable(piece.text().orElse(""));
        Html html = piece.link().map(link -> Html.link(addresses.of(link), words.isEmpty() ? link.name() : words)).orElseGet(() -> Html.text(words));
        Html weighted = piece.bold() ? Html.tag("strong", html) : html;
        return piece.italic() ? Html.tag("em", weighted) : weighted;
    }

    /** The game puts a space that never breaks beside an icon. "…" stands for what only a running game knows. */
    static String readable(String words) {
        return EntryWords.withMinus(words.replace('\u00a0', ' ')).replaceAll("…\\.+", "…");
    }

    /** What a thing does, line by line, and what its tooltip only promises. */
    Html effects(List<EffectLine> lines, List<EffectLine> never) {
        Html does = lines.isEmpty() ? Html.NOTHING : Html.tag("ul", lines.stream().map(this::line).toList());
        Html counts = Html.all(lines.stream().flatMap(line -> line.formula().stream()).distinct()
                .map(formula -> Html.styled("p", "note", Html.text("The game counts: " + formula))).toList());
        Html ownRules = lines.stream().noneMatch(line -> line.really().isPresent()) ? Html.NOTHING
                : Html.styled("p", "note", Html.text("This amount comes from the game's own rules; not yet seen in play."));
        List<EffectLine> impossible = never.stream().filter(line -> !line.noSuchEffect()).toList();
        Html notTrue = impossible.isEmpty() ? Html.NOTHING
                : Html.styled("div", "never", Html.text("By the game's rules this never happens:"), effects(impossible, List.of()));
        return Html.all(does, counts, ownRules, notTrue, inVain(never.stream().filter(EffectLine::noSuchEffect).toList()));
    }

    private Html inVain(List<EffectLine> lines) {
        if (lines.isEmpty()) {
            return Html.NOTHING;
        }
        Html says = text(lines.getFirst().text());
        for (int index = 1; index < lines.size(); index++) {
            says = Html.all(says, Html.text(lines.get(index - 1).endsWithColon() ? " " : ", "), text(lines.get(index).text()));
        }
        return Html.styled("p", "note", Html.text("The game's text says “"), says, Html.text("”; its data has no such effect."));
    }

    /** The same for one of several, where nothing would look like a mistake. */
    Html whatItDoes(Ref thing, List<EffectLine> lines, List<EffectLine> never) {
        return lines.isEmpty() && never.isEmpty() ? nothingAbout(thing) : effects(lines, never);
    }

    Html nothingAbout(Ref thing) {
        return Html.styled("p", "muted", Html.text(drafts.contains(thing) ? "Not known: the game's own text is a draft." : "The game says nothing about it."));
    }

    private Html line(EffectLine line) {
        Html says = line.really().filter(amount -> !amount.leftOpen())
                .map(amount -> Html.all(Html.text(right(amount)), Html.styled("small", "note", Html.text("The game's tooltip says: "), text(line.text()))))
                .orElseGet(() -> Html.all(text(line.text()), Html.text(line.really().map(amount -> " " + right(amount)).orElse(""))));
        return line.under() ? Html.styled("li", "under", says) : Html.tag("li", says);
    }

    private static String right(Amount amount) {
        String between = amount.leftOpen() ? ", " : ": ";
        return amount.of().map(of -> of + between).orElse("") + EntryWords.withMinus(amount.amount());
    }

    /** The same as a line of plain words, for the results of a search. */
    static String plain(EffectLine line) {
        Optional<Amount> really = line.really();
        String says = really.filter(amount -> !amount.leftOpen()).map(GameWords::right)
                .orElseGet(() -> plain(line.text()) + really.map(amount -> " " + right(amount)).orElse(""));
        return says.strip();
    }

    /** "+(level of the District × Population slots for each level) Population slot": right, and nothing for the result of a search. */
    static boolean isAFormula(EffectLine line) {
        return A_FORMULA.matcher(plain(line)).find();
    }

    /** Each with a stop. What stands under a heading stays with it. */
    static List<String> apart(List<EffectLine> lines) {
        var apart = new ArrayList<String>();
        for (EffectLine line : lines) {
            String says = withAStop(plain(line));
            if (line.under() && !apart.isEmpty()) {
                apart.add(apart.removeLast() + " " + says);
            } else {
                apart.add(says);
            }
        }
        return apart;
    }

    /** "When Targeting a Unit with Encircled: Applies Marked." for each line under the heading. */
    static List<String> eachWithItsHeading(List<EffectLine> lines) {
        var each = new ArrayList<String>();
        String heading = "";
        for (EffectLine line : lines) {
            String says = withAStop(plain(line));
            if (line.endsWithColon()) {
                heading = says;
            } else {
                each.add(line.under() ? (heading + " " + says).strip() : says);
            }
        }
        return each;
    }

    /** All of them in one text, each with a stop. */
    static String sentences(List<EffectLine> lines) {
        return lines.stream().map(line -> withAStop(plain(line))).collect(joining(" "));
    }

    static String withAStop(String words) {
        return words.isEmpty() || ".:!?…".indexOf(words.charAt(words.length() - 1)) >= 0 ? words : words + ".";
    }

    static String plain(List<Piece> text) {
        return readable(EffectLine.words(withCommas(text))).replaceAll(" {2,}", " ").strip();
    }

    static boolean hasALink(Stream<List<Piece>> texts) {
        return texts.flatMap(List::stream).anyMatch(piece -> piece.link().isPresent());
    }
}
