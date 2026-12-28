package ewshop.core.search;

import static java.util.Comparator.comparing;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Unit;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Finds what a player types, in the names and texts of everything that is listed. It simply looks at all of it, which takes a few
 * thousandths of a second.
 */
public final class Search {
    private static final int MOST_HITS = 20;
    private static final int FEWEST_LETTERS = 2;

    /** Of equally good hits these kinds come first, in this order. */
    private static final List<Kind> FIRST = List.of(Kind.MAJOR_FACTION, Kind.MINOR_FACTION, Kind.TERM, Kind.UNIT, Kind.TECHNOLOGY, Kind.HERO,
            Kind.DISTRICT, Kind.IMPROVEMENT, Kind.RESOURCE, Kind.POPULATION, Kind.TREATY, Kind.TRAIT, Kind.QUEST, Kind.HERO_SKILL,
            Kind.EQUIPMENT, Kind.ABILITY);

    /** Of equally good hits these come last, because they cannot be opened yet: the frontend's addresses.ts has none for them. */
    static final Set<Kind> WITHOUT_A_PAGE = Set.of(Kind.BATTLE_SKILL, Kind.DEED, Kind.ERA_EFFECT, Kind.HERO_SKILL, Kind.HERO_SKILL_TREE,
            Kind.NARRATIVE_EVENT, Kind.NOTABLE, Kind.POINT_OF_INTEREST, Kind.RESOURCE_DEPOSIT, Kind.TERM, Kind.TERRAIN, Kind.UNIT_CLASS);

    /** @param line the words that match, or if the name matches, the first thing the game says about it; empty when it says nothing */
    public record Hit(Ref ref, Optional<Ref> faction, Optional<String> line) {}

    private record Look(String name, Kind kind, Optional<Ref> faction, Optional<String> line) {}

    private final List<Entry> entries;
    private final Set<String> knownWords;

    public Search(Things things, List<Unit> units) {
        entries = Entry.of(things.byKey().values().stream().filter(Thing::listed).toList(), units).stream()
                .sorted(comparing((Entry entry) -> WITHOUT_A_PAGE.contains(entry.ref().kind())).thenComparing(entry -> placeOf(entry.ref().kind()))
                        .thenComparing(entry -> entry.ref().name().length()).thenComparing(entry -> entry.ref().name())
                        .thenComparing(entry -> entry.ref().key())).toList();
        knownWords = entries.stream().flatMap(entry -> Stream.concat(Stream.of(entry.about()), entry.lines().stream().map(Entry.Line::words)))
                .flatMap(words -> words.each().stream()).collect(Collectors.toUnmodifiableSet());
    }

    private static int placeOf(Kind kind) {
        int place = FIRST.indexOf(kind);
        return place < 0 ? FIRST.size() : place;
    }

    /**
     * @return the best first. Of things that would look the same in a list only one: the steps of a quest share their name and text. And
     *         only one that leads to a District, not one more for each of its levels
     */
    public List<Hit> find(String typed) {
        Question question = Question.of(typed);
        if (question.phrase().length() < FEWEST_LETTERS) {
            return List.of();
        }
        List<Match> matches = matches(question);
        if (matches.isEmpty()) {
            matches = matches(question.forgivingSlips(knownWords));
        }
        var seen = new HashSet<Look>();
        var keys = new HashSet<String>();
        return matches.stream().map(match -> new Hit(match.entry().ref(), match.entry().faction(), match.line().map(Entry.Line::text)))
                .filter(hit -> seen.add(new Look(hit.ref.name(), hit.ref.kind(), hit.faction, hit.line))).filter(hit -> keys.add(hit.ref.key()))
                .limit(MOST_HITS).toList();
    }

    private List<Match> matches(Question question) {
        List<Match> matches = matchesOfAllWords(question);
        Question shorter = question.withoutSmallWords();
        return matches.isEmpty() && !shorter.equals(question) ? matchesOfAllWords(shorter) : matches;
    }

    private List<Match> matchesOfAllWords(Question question) {
        return entries.stream().flatMap(entry -> question.match(entry).stream()).sorted(Match.BEST_FIRST).toList();
    }
}
