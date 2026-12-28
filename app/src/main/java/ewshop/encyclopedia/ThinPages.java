package ewshop.encyclopedia;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.codex.Entry;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** A page with a name and at most one line, and without a link to another thing. It answers, but no search should lead to it. */
final class ThinPages {
    private ThinPages() {}

    static boolean isThin(Entry entry, Facts facts) {
        return linesOf(entry) + facts.numbers().size() <= 1 && facts.parts().stream().allMatch(Html::isEmpty) && !namesAnotherThing(entry);
    }

    private static long linesOf(Entry entry) {
        long sentences = Stream.of(entry.text(), entry.lore()).flatMap(Optional::stream).map(GameWords::plain)
                .flatMap(SearchResult::sentencesOf).count();
        return sentences + entry.council().map(people -> EntryWords.withoutAPage(people).size()).orElse(0) + entry.effects().map(List::size).orElse(0) + entry.never().map(List::size).orElse(0);
    }

    /** Another thing of the same name does not count: that says nothing about either of them. */
    private static boolean namesAnotherThing(Entry entry) {
        boolean related = Stream.of(entry.faction().map(List::of), entry.whoHas(), entry.broughtBy(), entry.spreadBy(), entry.takenAwayBy(), entry.brings(),
                entry.neededBy(), entry.takesTheEffectOf(), entry.namedIn(), entry.status().flatMap(status -> status.noEffectWhile()),
                entry.status().flatMap(status -> status.immuneWith())).flatMap(Optional::stream).mapToInt(Collection::size).sum() > 0;
        Stream<List<Piece>> texts = Stream.concat(Stream.of(entry.text(), entry.lore()).flatMap(Optional::stream),
                entry.effects().stream().flatMap(List::stream).map(EffectLine::text));
        return related || GameWords.hasALink(texts);
    }
}
