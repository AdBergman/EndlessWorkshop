package ewshop.seo;

import ewshop.application.codex.Entry;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * A page with a name and at most one line, and without a link to another thing. It answers, but no search should lead to it. One line is enough
 * where it is a sentence, "Allows you to merge several Cities.", for that is what somebody asks who has read the name in the game.
 */
final class ThinPages {
    private static final int FEWEST_WORDS = 4;
    /** "+5 Defense", "Loses 20% Health": without its unit or its City the amount says nothing. */
    private static final Pattern AN_AMOUNT = Pattern.compile("^(?:\\P{L}|\\p{L}+ [^\\p{L}(“\"]).*");

    private ThinPages() {}

    static boolean isThin(Entry entry, Facts facts) {
        return linesOf(entry) + facts.numbers().size() <= 1 && facts.parts().stream().allMatch(Html::isEmpty) && !namesAnotherThing(entry)
                && !saysASentence(entry);
    }

    private static boolean saysASentence(Entry entry) {
        return Stream.concat(entry.text().map(GameWords::plain).stream(), entry.effects().stream().flatMap(List::stream).map(GameWords::plain))
                .anyMatch(words -> words.split(" ").length >= FEWEST_WORDS && !AN_AMOUNT.matcher(words).matches());
    }

    private static long linesOf(Entry entry) {
        long sentences = Stream.of(entry.text(), entry.lore()).flatMap(Optional::stream).map(GameWords::plain)
                .flatMap(SearchResult::sentencesOf).count();
        return sentences + entry.council().map(people -> EntryWords.withoutAPage(people).size()).orElse(0) + entry.effects().map(List::size).orElse(0) + entry.never().map(List::size).orElse(0);
    }

    /** Another thing of the same name does not count: that says nothing about either of them. */
    private static boolean namesAnotherThing(Entry entry) {
        boolean related = Stream.of(entry.faction().map(List::of), entry.whoHas(), entry.broughtBy(), entry.spreadBy(), entry.takenAwayBy(), entry.brings(),
                entry.neededBy(), entry.notWith(), entry.askedForBy(), entry.takesTheEffectOf(), entry.namedIn(),
                entry.status().flatMap(status -> status.noEffectWhile()),
                entry.status().flatMap(status -> status.immuneWith())).flatMap(Optional::stream).mapToInt(Collection::size).sum() > 0;
        Stream<List<Piece>> texts = Stream.concat(Stream.of(entry.text(), entry.lore()).flatMap(Optional::stream),
                entry.effects().stream().flatMap(List::stream).map(EffectLine::text));
        return related || GameWords.hasALink(texts);
    }
}
