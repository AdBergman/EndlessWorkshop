package ewshop.application.search;

import static java.util.Comparator.comparing;
import static java.util.Comparator.reverseOrder;
import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;
import static java.util.stream.Collectors.toUnmodifiableMap;
import static java.util.stream.Collectors.toUnmodifiableSet;

import ewshop.application.codex.Codex;
import ewshop.application.search.Match.Fit;
import ewshop.domain.Cities;
import ewshop.domain.FactionPowers;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Technology;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Unit;
import ewshop.domain.codex.Facts;
import ewshop.domain.codex.Status;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quests;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * Finds what a player types, in the names and texts of everything that is listed. It simply looks at all of it, which takes a few
 * thousandths of a second.
 */
public final class Search {
    /** For the file they are statuses: what empires think of each other, and why. A player who looks for a status does not mean them. */
    public static final String PUBLIC_OPINION = "publicOpinion";

    /** Of equally good hits these kinds come first, in this order. */
    private static final List<Kind> FIRST = List.of(Kind.MAJOR_FACTION, Kind.MINOR_FACTION, Kind.TERM, Kind.UNIT, Kind.TECHNOLOGY, Kind.HERO,
            Kind.DISTRICT, Kind.IMPROVEMENT, Kind.RESOURCE, Kind.POPULATION, Kind.TREATY, Kind.FACTION_ACTION, Kind.ACTION, Kind.TRAIT, Kind.QUEST,
            Kind.HERO_SKILL, Kind.EQUIPMENT, Kind.ABILITY);

    /**
     * @param onlyFor of a technology or a building: the factions that can have it; empty when all of them can. Of a power, if several factions have it
     * @param points what a trait costs in a faction that the player puts together. A faction can have a trait of the same name
     * @param place  of a quest in the story of its faction. The steps of a chapter have the same name
     * @param on     who can have the status. Two can have the same name, one for an army and one for a unit in a battle
     * @param line   the words that match, or if the name matches, the first thing the game says about it; empty when it says nothing
     * @param from   what brings the status, by kind, the most first; empty when the file does not say
     * @param sources of a unit or a building: the ways to get it; empty where there is none to tell
     * @param byKey  neither its name nor its words have what was typed, only its key has it
     */
    public record Hit(Ref ref, Optional<Ref> faction, Optional<List<Ref>> onlyFor, Optional<Integer> points, Optional<Place> place,
                      Optional<Status.On> on, boolean inBattle, Optional<String> line, Optional<List<From>> from,
                      Optional<List<Source>> sources, boolean byKey) {}

    /** @param name only where it is a single one */
    public record From(Kind kind, int count, Optional<String> name) {}

    /**
     * @param all   how many there are
     * @param kinds how many in each list, the most first, also of those that were not asked for
     * @param hits  the part that was asked for
     */
    public record Found(int all, List<Count> kinds, List<Hit> hits) {}

    /** @param kind the word for the list: the kind, or {@link #PUBLIC_OPINION} */
    public record Count(String kind, int count) {}

    /** What a reader sees of a hit. The key only where he has typed one. */
    private record Look(String name, Kind kind, Optional<Ref> faction, Optional<Integer> points, Optional<Place> place, Optional<Status.On> on,
                        boolean inBattle, Optional<String> line, Optional<String> key) {
        static Look of(Hit hit) {
            return new Look(hit.ref.name(), hit.ref.kind(), hit.faction, hit.points, hit.place, hit.on, hit.inBattle, hit.line,
                    Optional.of(hit.ref.key()).filter(_ -> hit.byKey));
        }
    }

    private record Action(String name, Ref standsForAll) {}

    private final List<Entry> entries;
    private final Set<Entry> levels;
    private final Set<String> knownWords;
    private final Keys keys;
    private final Map<String, List<Ref>> onlyFor;
    private final Map<String, List<Source>> sources;
    private final Map<Ref, Integer> points;
    private final Map<Ref, Ref> sameAction;
    private final Map<Ref, Status> statuses;
    private final Map<Ref, List<From>> causes;

    public static Search of(GameData game, Codex codex) {
        return new Search(game.things(), game.units().units(), game.technologies().technologies(), game.cities(), game.quests(), game.codex(),
                codex::broughtBy, FactionPowers.of(game));
    }

    /**
     * @param broughtBy what gives a status
     * @param powers    who has each power of a faction
     */
    Search(Things things, List<Unit> units, List<Technology> technologies, Cities cities, Quests quests, Facts codex,
           Function<Ref, List<Ref>> broughtBy, Map<Ref, List<Ref>> powers) {
        onlyFor = Stream.of(technologies.stream().map(one -> Map.entry(one.ref().key(), one.onlyFor())),
                cities.buildings().stream().map(one -> Map.entry(one.ref().key(), one.onlyFor())),
                powers.entrySet().stream().map(one -> Map.entry(one.getKey().key(), one.getValue()))
                        .filter(one -> one.getValue().size() > 1)).flatMap(Function.identity()).filter(one -> !one.getValue().isEmpty())
                .collect(toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue));
        sources = Stream.concat(units.stream().map(one -> Map.entry(one.ref().key(), one.sources())),
                cities.buildings().stream().map(one -> Map.entry(one.ref().key(), one.sources()))).filter(one -> !one.getValue().isEmpty())
                .collect(toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue));
        points = codex.points();
        sameAction = codex.sameAction();
        statuses = codex.statuses();
        causes = statuses.keySet().stream().collect(toUnmodifiableMap(Function.identity(), status -> byKind(broughtBy.apply(status))));
        levels = Entry.levels(cities.districts(), things).collect(toUnmodifiableSet());
        List<Thing> listed = things.byKey().values().stream().filter(thing -> thing.listed() && thing.levelOf().isEmpty()).toList();
        List<Entry> all = Stream.concat(Entry.of(listed, units, technologies, quests, codex.inTheGame()).stream(), levels.stream()).toList();
        Set<String> toldAbout = all.stream().filter(entry -> !entry.lines().isEmpty()).map(entry -> entry.ref().name()).collect(toUnmodifiableSet());
        entries = all.stream().sorted(comparing((Entry entry) -> entry.lines().isEmpty() && toldAbout.contains(entry.ref().name()))
                .thenComparing(entry -> codex.rulesOfBattle().contains(entry.ref())).thenComparing(entry -> placeOf(entry.ref().kind()))
                .thenComparing(entry -> Leveled.of(entry.ref().name())).thenComparing(entry -> causes.getOrDefault(entry.ref(), List.of()).isEmpty())
                .thenComparing(entry -> entry.ref().key())).toList();
        knownWords = entries.stream().flatMap(entry -> Stream.concat(Stream.of(entry.about()), entry.lines().stream().map(Entry.Line::words)))
                .flatMap(words -> words.each().stream()).collect(toUnmodifiableSet());
        keys = new Keys(entries.stream().filter(entry -> !levels.contains(entry)));
    }

    private static List<From> byKind(List<Ref> things) {
        return things.stream().collect(groupingBy(Ref::kind)).entrySet().stream()
                .map(one -> new From(one.getKey(), one.getValue().size(), Optional.of(one.getValue().getFirst().name()).filter(_ -> one.getValue().size() == 1)))
                .sorted(comparing(From::count, reverseOrder()).thenComparing(From::kind)).toList();
    }

    private static int placeOf(Kind kind) {
        int place = FIRST.indexOf(kind);
        return place < 0 ? FIRST.size() : place;
    }

    /**
     * The best first. Without a question these are all things of the kinds, by name.
     *
     * @param kinds the words for the lists; none means all
     * @param from  how many hits the reader has already
     * @param most  how many he wants now
     */
    public Found find(String typed, Set<String> kinds, int from, int most) {
        List<Hit> all = typed.isBlank() && !kinds.isEmpty() ? distinct(byName()) : distinct(search(Question.start(typed)));
        List<Hit> wanted = all.stream().filter(hit -> kinds.isEmpty() || kinds.contains(listOf(hit.ref))).toList();
        List<Count> counts = all.stream().collect(groupingBy(hit -> listOf(hit.ref), counting())).entrySet().stream()
                .map(kind -> new Count(kind.getKey(), kind.getValue().intValue()))
                .sorted(comparing(Count::count, reverseOrder()).thenComparing(Count::kind)).toList();
        return new Found(wanted.size(), counts, wanted.stream().skip(from).limit(most).toList());
    }

    /**
     * Whoever types "TeamPlayer" or "Unit_Heron" means a key, and still a name comes before it, unless the key is whole. For everybody else a
     * key is the last thing to try.
     */
    private List<Match> search(String typed) {
        List<Match> named = searchInWords(typed);
        if (!named.isEmpty() && !Keys.isLikeOne(typed)) {
            return named;
        }
        List<Match> keyed = keys.with(typed);
        boolean isWhole = keyed.stream().limit(1).anyMatch(match -> match.entry().ref().key().equalsIgnoreCase(typed.strip()));
        return isWhole ? together(keyed, named) : together(named, keyed);
    }

    /**
     * "slowd" is inside of "Slow Destruction", and yet somebody means Slowed. So where no name has what was typed, and it is no word of the game,
     * the names that it may be with a slip come first.
     */
    private List<Match> searchInWords(String typed) {
        List<Match> found = Question.ask(typed, knownWords, this::matches);
        if (found.isEmpty() || found.getFirst().fit().isGood() || knownWords.containsAll(Words.of(typed).each())) {
            return found;
        }
        List<Match> nearly = Question.askForgivingSlips(typed, knownWords, this::matches).stream().filter(match -> match.fit().isGood()).toList();
        return together(nearly, found);
    }

    private static List<Match> together(List<Match> first, List<Match> others) {
        Set<Entry> there = first.stream().map(Match::entry).collect(toSet());
        return Stream.concat(first.stream(), others.stream().filter(match -> !there.contains(match.entry()))).toList();
    }

    private String listOf(Ref thing) {
        boolean isAnOpinion = Optional.ofNullable(statuses.get(thing)).filter(status -> status.on() == Status.On.PUBLIC_OPINION).isPresent();
        return isAnOpinion ? PUBLIC_OPINION : thing.kind().toString();
    }

    private List<Match> matches(Question question) {
        return entries.stream().flatMap(entry -> question.match(entry).stream()).sorted(Match.BEST_FIRST).toList();
    }

    /** A list has a District once, under the name of its first level. */
    private List<Match> byName() {
        return entries.stream().filter(entry -> !levels.contains(entry)).map(entry -> Match.of(entry, Fit.WHOLE_NAME))
                .sorted(comparing(match -> match.entry().ref().name(), String.CASE_INSENSITIVE_ORDER)).toList();
    }

    /**
     * Of things that would look the same in a list only one: many villages give the same quest. And only one that leads to a District, not one
     * more for each of its levels, and one for each action of the player.
     */
    private List<Hit> distinct(List<Match> matches) {
        var looks = new HashSet<Look>();
        var keys = new HashSet<String>();
        var actions = new HashSet<Action>();
        return matches.stream().map(this::hit).filter(hit -> looks.add(Look.of(hit))).filter(hit -> keys.add(hit.ref.key()))
                .filter(hit -> hit.byKey || !sameAction.containsKey(hit.ref) || actions.add(new Action(hit.ref.name(), sameAction.get(hit.ref)))).toList();
    }

    private Hit hit(Match match) {
        Entry entry = match.entry();
        Optional<Status> status = Optional.ofNullable(statuses.get(entry.ref()));
        return new Hit(entry.ref(), entry.faction(), Optional.ofNullable(onlyFor.get(entry.ref().key())),
                Optional.ofNullable(points.get(entry.ref())), entry.place(), status.map(Status::on), status.filter(Status::inBattle).isPresent(),
                match.line().map(Entry.Line::text),
                Optional.ofNullable(causes.get(entry.ref())).filter(from -> !from.isEmpty()),
                Optional.ofNullable(sources.get(entry.ref().key())), match.fit() == Fit.KEY);
    }
}
