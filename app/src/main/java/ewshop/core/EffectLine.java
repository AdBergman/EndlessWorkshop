package ewshop.core;

import static java.util.stream.Collectors.joining;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * One line of what a thing does.
 *
 * @param text         what the game's tooltip says
 * @param under        it belongs under the line before it, such as "When it burns:"
 * @param really       only where the tooltip is wrong or leaves the amount open: the whole amount by the game's rules. The text then holds
 *                     everything that the tooltip says about this amount, also when it needs several lines for it. {@link Amount#leftOpen}
 *                     tells the two apart
 * @param notInTooltip the game applies this effect and hides it from the player
 * @param noSuchEffect the tooltip says it, and the data of the thing has nothing that does it. Only among the lines that never happen
 * @param change       what it does to the yields of an empire. Empty when it is about something else, and {@link How#TAKES} of
 *                     nothing where it takes what is no yield, such as a Friend
 */
public record EffectLine(List<Piece> text, boolean under, Optional<Amount> really, boolean notInTooltip, boolean noSuchEffect,
                         Optional<Change> change) {
    private static final Pattern SPACES = Pattern.compile("\\s+");

    /**
     * @param of       what it is an amount of, such as Shield. Empty for a whole sentence, "Defense reduces the damage"
     * @param amount   with its unit, such as "8 per Determination + 4 per Might" or "3% per Intuition"
     * @param leftOpen the tooltip has no amount, "When winning a Battle:", and this one completes it. Otherwise the tooltip has a wrong one
     */
    public record Amount(Optional<String> of, String amount, boolean leftOpen) {

        /** Instead of a wrong one. */
        public Amount(Optional<String> of, String amount) {
            this(of, amount, false);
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
    public EffectLine(List<Piece> text, boolean under, Optional<Amount> really) {
        this(text, under, really, false, false, Optional.empty());
    }

    /** Without the heading that it stands under. */
    public EffectLine onItsOwn() {
        return new EffectLine(text, false, really, notInTooltip, noSuchEffect, change);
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
            nested.add(new EffectLine(line.text, line.under || under && !isHeading, line.really, line.notInTooltip, line.noSuchEffect,
                    line.change));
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

    private EffectLine plain() {
        var words = new Piece(Optional.of(words()), Optional.empty(), Optional.empty(), false, false);
        return new EffectLine(List.of(words), under, really, notInTooltip, noSuchEffect, Optional.empty());
    }

    /** The same words, in other pieces. */
    public EffectLine saying(List<Piece> pieces) {
        return new EffectLine(pieces, under, really, notInTooltip, noSuchEffect, change);
    }

    public EffectLine notUnder() {
        return new EffectLine(text, false, really, notInTooltip, noSuchEffect, change);
    }

    /** With the right amount in place of the one in the text. */
    public EffectLine really(Amount amount) {
        return new EffectLine(text, under, Optional.of(amount), notInTooltip, noSuchEffect, change);
    }

    public EffectLine hiddenByTheGame() {
        return new EffectLine(text, under, really, true, noSuchEffect, change);
    }

    public EffectLine ofNoEffect() {
        return new EffectLine(text, under, really, notInTooltip, true, change);
    }

    /** Without icons, links and weight. */
    public String words() {
        return words(text);
    }

    public static String words(List<Piece> text) {
        return SPACES.matcher(text.stream().flatMap(piece -> piece.text().stream()).collect(joining())).replaceAll(" ").strip();
    }

    /** One with an amount of its own says something without the lines behind it. */
    public boolean endsWithColon() {
        return really.isEmpty() && text.getLast().text().orElse("").endsWith(":");
    }
}
