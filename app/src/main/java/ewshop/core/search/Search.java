package ewshop.core.search;

import static java.util.Comparator.comparing;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Unit;
import ewshop.core.quest.Place;
import ewshop.core.quest.Quests;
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

    /** Of equally good hits these kinds come first, in this order. */
    private static final List<Kind> FIRST = List.of(Kind.MAJOR_FACTION, Kind.MINOR_FACTION, Kind.TERM, Kind.UNIT, Kind.TECHNOLOGY, Kind.HERO,
            Kind.DISTRICT, Kind.IMPROVEMENT, Kind.RESOURCE, Kind.POPULATION, Kind.TREATY, Kind.TRAIT, Kind.QUEST, Kind.HERO_SKILL,
            Kind.EQUIPMENT, Kind.ABILITY);

    /** Of equally good hits these come last, because they cannot be opened yet: the frontend's addresses.ts has none for them. */
    static final Set<Kind> WITHOUT_A_PAGE = Set.of(Kind.BATTLE_SKILL, Kind.DEED, Kind.ERA_EFFECT, Kind.NOTABLE,
            Kind.POINT_OF_INTEREST, Kind.RESOURCE_DEPOSIT, Kind.TERM, Kind.TERRAIN, Kind.UNIT_CLASS);

    /**
     * @param place of a quest in the story of its faction. The steps of a chapter have the same name
     * @param line  the words that match, or if the name matches, the first thing the game says about it; empty when it says nothing
     */
    public record Hit(Ref ref, Optional<Ref> faction, Optional<Place> place, Optional<String> line) {}

    private record Look(String name, Kind kind, Optional<Ref> faction, Optional<Place> place, Optional<String> line) {}

    private final List<Entry> entries;
    private final Set<String> knownWords;

    public Search(Things things, List<Unit> units, Quests quests) {
        entries = Entry.of(things.byKey().values().stream().filter(Thing::listed).toList(), units, quests).stream()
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
     * @return the best first. Of things that would look the same in a list only one: many villages give the same quest. And
     *         only one that leads to a District, not one more for each of its levels
     */
    public List<Hit> find(String typed) {
        List<Match> matches = Question.ask(typed, knownWords, this::matches);
        var seen = new HashSet<Look>();
        var keys = new HashSet<String>();
        return matches.stream()
                .map(match -> new Hit(match.entry().ref(), match.entry().faction(), match.entry().place(), match.line().map(Entry.Line::text)))
                .filter(hit -> seen.add(new Look(hit.ref.name(), hit.ref.kind(), hit.faction, hit.place, hit.line)))
                .filter(hit -> keys.add(hit.ref.key())).limit(MOST_HITS).toList();
    }

    private List<Match> matches(Question question) {
        return entries.stream().flatMap(entry -> question.match(entry).stream()).sorted(Match.BEST_FIRST).toList();
    }
}
