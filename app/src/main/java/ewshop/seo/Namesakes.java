package ewshop.seo;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;

import ewshop.application.codex.Entry;
import ewshop.application.codex.Entry.Cause;
import ewshop.application.codex.Entry.Same;
import ewshop.application.codex.Owner;
import ewshop.domain.Ref;
import ewshop.domain.codex.Status;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * Many things share a name, and a search has to tell them apart. Some stand in the file twice, word for word: then a search should know only
 * one of the two pages.
 *
 * @param codex finds an entry by its key
 */
record Namesakes(Function<String, Optional<Entry>> codex, Addresses addresses, AllFacts facts) {

    /** @return that the other says and does nothing that the thing of the entry does not say and do as well */
    static boolean addsNothing(Same other, Entry entry) {
        List<Ref> who = Owner.refs(entry.whoHas().orElse(List.of()));
        List<Ref> causes = entry.broughtBy().stream().flatMap(List::stream).map(Cause::by).toList();
        return other.saysNothingElse() && Listing.of(other.ref().kind()).equals(Listing.of(entry.ref().kind()))
                && other.faction().equals(entry.faction()) && isOnTheSame(other, entry)
                && who.containsAll(other.whoHas().orElse(List.of())) && causes.containsAll(other.broughtBy().orElse(List.of()));
    }

    private static boolean isOnTheSame(Same other, Entry entry) {
        return other.on().equals(entry.status().map(Status::on)) && other.inBattle() == entry.status().filter(Status::inBattle).isPresent();
    }

    /** The one whose page a search should lead to. Mostly it is the thing itself. */
    Ref mainOf(Entry entry) {
        // What a record says stands on its page alone, so no two of these are the same.
        if (!facts.of(entry).isEmpty()) {
            return entry.ref();
        }
        // The address without a key in it is the oldest one, and people find it today. So it is never given up for another.
        List<Entry> same = others(entry).filter(other -> seenFrom(other, entry).filter(it -> addsNothing(it, other)).isPresent()).toList();
        List<Entry> sayMore = same.stream().filter(other -> seenFrom(entry, other).filter(it -> addsNothing(it, entry)).isEmpty()).toList();
        List<Ref> all = Stream.concat(Stream.of(entry), same.stream()).map(Entry::ref).toList();
        Stream<Ref> best = sayMore.isEmpty() || all.stream().anyMatch(addresses::isWithoutAKey) ? all.stream() : sayMore.stream().map(Entry::ref);
        return best.min(comparing((Ref ref) -> addresses.of(ref).length()).thenComparing(addresses::of)).orElseThrow();
    }

    private Stream<Entry> others(Entry entry) {
        return entry.sameName().stream().flatMap(List::stream).map(Same::ref)
                .filter(ref -> Listing.of(ref.kind()).equals(Listing.of(entry.ref().kind()))).flatMap(ref -> codex.apply(ref.key()).stream());
    }

    private static Optional<Same> seenFrom(Entry one, Entry other) {
        return one.sameName().stream().flatMap(List::stream).filter(same -> same.ref().equals(other.ref())).findFirst();
    }

    /** What a search shows. Where another of the name would look the same there, it begins with what tells this one apart. */
    SearchResult resultOf(Entry entry) {
        SearchResult result = SearchResult.of(entry, facts.of(entry));
        return others(entry).filter(other -> SearchResult.of(other, facts.of(other)).equals(result))
                .flatMap(other -> seenFrom(other, entry).flatMap(it -> difference(it, other)).stream()).findFirst().map(result::beginningWith).orElse(result);
    }

    private static Optional<String> difference(Same it, Entry other) {
        if (!isOnTheSame(it, other)) {
            return Optional.of(EntryWords.kindOf(it) + ".");
        }
        String otherWords = other.text().map(GameWords::plain).orElse("") + " " + GameWords.sentences(other.effects().orElse(List.of()));
        return it.says().flatMap(lines -> SearchResult.sentencesOf(GameWords.sentences(lines)).filter(not(otherWords::contains)).findFirst())
                .or(() -> it.whoHas().map(who -> SearchResult.others("Owners:", who)))
                .or(() -> it.broughtBy().map(causes -> SearchResult.others(EntryWords.broughtBy(it.ref().kind()), causes)));
    }
}
