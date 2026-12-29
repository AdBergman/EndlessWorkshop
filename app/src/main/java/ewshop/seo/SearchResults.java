package ewshop.seo;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;

import ewshop.application.codex.Entry;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Stream;
import org.springframework.util.function.SingletonSupplier;

/**
 * What a search shows of each thing. Many do the same: 15 pets are a "Common pet for Heroes.", and six skills begin with the same three lines.
 * Then each says first what only it has, in the game's own words or numbers, and its name where the game has nothing.
 */
final class SearchResults {
    private final AllFacts facts;
    private final Namesakes namesakes;
    /** Only of those that would look like another. All pages have to be known for that, so it is done once, when the first is asked for. */
    private final Supplier<Map<Ref, SearchResult>> toldApart;

    /** @param found the things that a search can lead to */
    SearchResults(AllFacts facts, Namesakes namesakes, Supplier<Stream<Entry>> found) {
        this.facts = facts;
        this.namesakes = namesakes;
        this.toldApart = SingletonSupplier.of(() -> tellApart(found.get().toList()));
    }

    SearchResult of(Entry entry) {
        return Optional.ofNullable(toldApart.get().get(entry.ref())).orElseGet(() -> namesakes.resultOf(entry));
    }

    private Map<Ref, SearchResult> tellApart(List<Entry> found) {
        Map<String, Map<Entry, SearchResult>> same = new HashMap<>();
        for (Entry entry : found) {
            SearchResult result = namesakes.resultOf(entry);
            same.computeIfAbsent(result.description(), _ -> new LinkedHashMap<>()).put(entry, result);
        }
        var apart = new HashMap<Ref, SearchResult>();
        same.values().stream().filter(group -> group.size() > 1).forEach(group -> apart.putAll(tellApart(group)));
        return apart;
    }

    private Map<Ref, SearchResult> tellApart(Map<Entry, SearchResult> group) {
        List<Function<Entry, Optional<String>>> ways = List.of(entry -> lineOfItsOwn(entry, group.keySet()), SearchResults::howItIsUsed,
                SearchResults::whatItIsOn,
                entry -> entry.faction().map(owner -> owner.name() + "."), SearchResults::whatItBrings,
                entry -> Optional.of(SearchResult.others(entry).strip()), this::numbers);
        var apart = new HashMap<Ref, SearchResult>();
        for (Function<Entry, Optional<String>> way : ways) {
            Map<String, List<Entry>> byWords = group.keySet().stream().filter(entry -> way.apply(entry).filter(words -> !words.isEmpty()).isPresent())
                    .collect(groupingBy(entry -> way.apply(entry).orElseThrow()));
            byWords.forEach((words, entries) -> {
                if (entries.size() == 1) {
                    apart.computeIfAbsent(entries.getFirst().ref(), _ -> group.get(entries.getFirst()).beginningWith(words));
                }
            });
        }
        group.forEach((entry, result) -> apart.computeIfAbsent(entry.ref(), _ -> result.beginningWith(nameOf(entry, result))));
        return apart;
    }

    /** With the heading that it stands under. */
    private static Optional<String> lineOfItsOwn(Entry entry, Collection<Entry> group) {
        List<String> all = group.stream().filter(other -> !other.equals(entry)).flatMap(other -> linesOf(other).stream()).toList();
        return linesOf(entry).stream().filter(line -> !all.contains(line)).findFirst();
    }

    private static List<String> linesOf(Entry entry) {
        return entry.effects().map(GameWords::eachWithItsHeading).orElse(List.of());
    }

    private static Optional<String> howItIsUsed(Entry entry) {
        return entry.active().map(active -> EntryWords.sentence(EntryWords.use(active, EntryPage.userOf(entry)).replace(" · ", ", ")));
    }

    /** "On a Unit, in battle." */
    private static Optional<String> whatItIsOn(Entry entry) {
        return entry.status().map(_ -> EntryWords.kindLine(entry).split(" · ", 2)).filter(parts -> parts.length > 1)
                .map(parts -> EntryWords.sentence(parts[1].replace(" · ", ", ")));
    }

    /** An effect of a companion comes with a trait of the same name, which does the rest. */
    private static Optional<String> whatItBrings(Entry entry) {
        return Optional.of(entry.brings().stream().flatMap(List::stream).filter(one -> one.ref().kind() == Kind.TRAIT && one.ref().name().equals(entry.ref().name()))
                .flatMap(one -> one.effects().stream()).map(GameWords::sentences).collect(joining(" ")));
    }

    private Optional<String> numbers(Entry entry) {
        return Optional.of(facts.of(entry).numbers().stream().map(fact -> fact.name() + " " + fact.value()).limit(4).collect(joining(", ")))
                .filter(words -> !words.isEmpty()).map(words -> words + ".");
    }

    private static String nameOf(Entry entry, SearchResult result) {
        return entry.ref().name() + (result.description().contains(": ") ? "." : ":");
    }
}
