package ewshop.domain;

import static java.util.stream.Collectors.joining;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import lombok.With;

/**
 * One line of what a thing does.
 *
 * @param text         what the game's tooltip says, or a sentence that means the same
 * @param under        it belongs under the line before it, such as "When it burns:"
 * @param really       only where the tooltip is wrong or leaves the amount open: the whole amount by the game's rules. The text then holds
 *                     everything that the tooltip says about this amount, also when it needs several lines for it. {@link Amount#leftOpen}
 *                     tells the two apart
 * @param notInTooltip the game applies this effect and hides it from the player
 * @param noSuchEffect the tooltip says it, and the data of the thing has nothing that does it. Only among the lines that never happen
 * @param change       what it does to the yields of an empire. Empty when it is about something else, and {@link How#TAKES} of
 *                     nothing where it takes what is no yield, such as a Friend
 * @param formula      what the game counts with, where the text is a sentence in its place
 */
@With
public record EffectLine(List<Piece> text, boolean under, Optional<Amount> really, boolean notInTooltip, boolean noSuchEffect,
                         Optional<Change> change, Optional<String> formula) {
    private static final Pattern SPACES = Pattern.compile("\\s+");
    private static final Pattern NUMBER = Pattern.compile("\\d");
    /** Every word of it has a capital letter: "Movement Points outside battle" is about Movement Points. */
    private static final Pattern NAME = Pattern.compile("^\\s*\\p{Lu}[\\p{L}'’-]*( \\p{Lu}[\\p{L}'’-]*)*");

    /**
     * @param of       what it is an amount of, such as Shield. Empty for a whole sentence, "Defense reduces the damage"
     * @param amount   with its unit, such as "8 per Determination + 4 per Might" or "3% per Intuition"
     * @param leftOpen the tooltip has no amount, "When winning a Battle:", and this one completes it. Otherwise the tooltip has a wrong one
     */
    public record Amount(Optional<String> of, String amount, boolean leftOpen) {

        /** Instead of a wrong one. */
        public Amount(String of, String amount) {
            this(Optional.of(of), amount, false);
        }

        /** The same for a whole sentence. */
        public Amount(String amount) {
            this(Optional.empty(), amount, false);
        }
    }

    /** The answer to "I am short of Dust, what helps?", for every page. */
    public record Change(How how, List<Yield.Kind> of) {}

    public enum How {
        /** "+2 Dust". */
        GIVES,
        /** Less has to be paid or is lost: "-15 Industry cost on Improvement", "-50% Approval Penalty from Overexpansion". */
        SAVES,
        /** There is less of it, "-1 Dust per Moth", or more has to be paid, "+50% Influence cost on Foundation". */
        TAKES;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /** About no yield. */
    public EffectLine(List<Piece> text, boolean under) {
        this(text, under, Optional.empty(), false, false, Optional.empty(), Optional.empty());
    }

    /** What somebody asks who is short of a yield. */
    public boolean does(How how, Yield.Kind of) {
        return change.filter(one -> one.how() == how && one.of().contains(of)).isPresent();
    }

    /** Without the heading that it stands under. */
    public EffectLine onItsOwn() {
        return withUnder(false);
    }

    /** For lines that were cut off: a heading says nothing without what stood under it. */
    public static List<EffectLine> withoutHeadingAtTheEnd(List<EffectLine> lines) {
        int count = lines.size();
        while (count > 0 && lines.get(count - 1).endsWithColon()) {
            count--;
        }
        return lines.subList(0, count);
    }

    /**
     * The game prints "Adds an effect to City Hall:" and the lines that belong to it as equal lines. What follows a line that ends with a colon
     * belongs under it, until the next one. A heading with nothing behind it says nothing.
     */
    public static List<EffectLine> underTheirHeadings(List<EffectLine> lines) {
        var nested = new ArrayList<EffectLine>();
        boolean under = false;
        for (EffectLine line : withoutHeadingAtTheEnd(lines)) {
            boolean isHeading = line.endsWithColon();
            nested.add(line.withUnder(line.under || under && !isHeading));
            under = under || isHeading;
        }
        return nested;
    }

    /**
     * The same line says something new under another heading: a trait can give the same to a City Hall and to a Ministry. The same words are the
     * same line, also when only one of them has a word in bold.
     */
    public static List<EffectLine> withoutRepeats(List<EffectLine> lines) {
        var byHeading = new LinkedHashMap<Optional<EffectLine>, Map<EffectLine, EffectLine>>();
        Optional<EffectLine> heading = Optional.empty();
        for (EffectLine line : lines) {
            if (line.endsWithColon()) {
                heading = Optional.of(line);
            }
            byHeading.computeIfAbsent(heading, _ -> new LinkedHashMap<>()).putIfAbsent(line.plain(), line);
        }
        return byHeading.values().stream().flatMap(once -> once.values().stream()).toList();
    }

    /** The site prints "+2 Food on Mine" and "+2 Industry on Mine" as one line, "+2 Food, Industry on Mine". These stand together here. */
    public static List<List<EffectLine>> asPrinted(List<EffectLine> lines) {
        var printed = new ArrayList<List<EffectLine>>();
        for (EffectLine line : lines) {
            if (printed.isEmpty() || !line.isLike(printed.getLast().getLast())) {
                printed.add(new ArrayList<>());
            }
            printed.getLast().add(line);
        }
        return printed;
    }

    /** It differs only in what it names. The same rule as in the frontend, joinedLines.ts. */
    private boolean isLike(EffectLine other) {
        Optional<String> words = wordsWithoutTheName();
        return words.isPresent() && under == other.under && words.equals(other.wordsWithoutTheName());
    }

    /** "+2 on Mine". Empty for a line of another form. */
    private Optional<String> wordsWithoutTheName() {
        if (text.size() < 2 || really.isPresent() || text.get(1).icon().isEmpty() || !NUMBER.matcher(text.getFirst().text().orElse("")).find()) {
            return Optional.empty();
        }
        var others = new ArrayList<>(text);
        others.set(1, text.get(1).withText(text.get(1).text().map(name -> NAME.matcher(name).replaceFirst(""))));
        return Optional.of(words(others));
    }

    private EffectLine plain() {
        var words = new Piece(Optional.of(words()), Optional.empty(), Optional.empty(), false, false);
        return withText(List.of(words)).withChange(Optional.empty());
    }

    public EffectLine notUnder() {
        return withUnder(false);
    }

    /** With the right amount in place of the one in the text. */
    public EffectLine really(Amount amount) {
        return withReally(Optional.of(amount));
    }

    public EffectLine hiddenByTheGame() {
        return withNotInTooltip(true);
    }

    public EffectLine ofNoEffect() {
        return withNoSuchEffect(true);
    }

    /** Without icons, links and weight. */
    public String words() {
        return words(text);
    }

    /** What is true: the words, or the right amount where the tooltip has a wrong one. */
    public String rightWords() {
        return really.filter(amount -> !amount.leftOpen).map(Amount::amount).orElseGet(this::words);
    }

    public static String words(List<Piece> text) {
        return SPACES.matcher(text.stream().flatMap(piece -> piece.text().stream()).collect(joining())).replaceAll(" ").strip();
    }

    /** One with an amount of its own says something without the lines behind it. */
    public boolean endsWithColon() {
        return really.isEmpty() && text.getLast().text().orElse("").endsWith(":");
    }
}
