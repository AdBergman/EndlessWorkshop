package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.core.Building.FactionEra;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Source.Opens;
import ewshop.core.Source.Way;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** When a thing can be had, and every way to get it. The export writes this alike for units, buildings, items, heroes and technologies. */
final class SourceReader {
    private static final String NAMES = """
            SELECT path, title FROM names
            WHERE visibility = 'public' AND title IS NOT NULL
              AND path IN (SELECT to_path FROM derived_links
                           WHERE field = 'sources' AND (place LIKE '$.from[%].key' OR place LIKE '$.hidden[%].key'))
            """;

    /** The skill that gives an ability to a hero. Players see the skill. Where several give the same ability, the way names the ability. */
    private static final String SKILLS = """
            SELECT gives.to_path AS ability, min(gives.path) AS skill
            FROM derived_links gives
            JOIN derived_fields kind ON kind.path = gives.path AND kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'heroSkill'
            WHERE gives.field = 'gives' GROUP BY gives.to_path HAVING count(DISTINCT gives.path) = 1
            """;

    private record Name(String path, String title) {}

    private record Skill(String ability, String skill) {}

    /** @param hidden ways that the game gives without saying so */
    private record Sources(@Nullable Integer era, @Nullable Map<String, Integer> eras, List<Route> from, List<Route> hidden) {
        String usedList() {
            return from.isEmpty() ? "$.hidden" : "$.from";
        }

        List<Route> used() {
            return from.isEmpty() ? hidden : from;
        }
    }

    /** @param choice the answer that a quest needs, by its name from inside the game */
    private record Route(String kind, @Nullable Integer era, @Nullable String opens, @Nullable Integer step, @Nullable String when,
                         @Nullable String choice, @Nullable Object drawn, @Nullable Boolean oneOf, @Nullable String scenario, @Nullable List<String> factions,
                         @Nullable List<String> closedBy, @Nullable List<Found> foundIn) {
        /**
         * Some ways are only in a scenario, such as the tutorial, and some only for factions that players make. Without this, "for nobody" would
         * turn into "for all of them".
         */
        boolean isForAFactionOfTheGame() {
            return scenario == null && (factions == null || !factions.isEmpty());
        }

        boolean isLoot() {
            return kind.equals("lootTable");
        }
    }

    private record Found(String place, @Nullable String key) {}

    /**
     * @param where  what kind of place gives it, in the words of the export
     * @param givers the paths of the factions whose armies leave it, or of the Fortresses
     */
    record LootTable(String path, List<String> where, List<String> givers) {}

    /**
     * What gives a population. The export has ways for it that nothing else has.
     *
     * @param kind     in the words of the export
     * @param factions the keys of those it works for
     * @param closedBy the traits that take it away from the others
     */
    record Giver(String kind, Optional<Ref> thing, List<String> factions, List<Ref> closedBy) {
        boolean isThing(Ref other) {
            return thing.equals(Optional.of(other));
        }
    }

    /** @param era the first Era; empty from the start, and for what does not come with an Era */
    record Availability(boolean fromTheStart, Optional<Integer> era, List<Source> ways) {}

    private final Catalogue catalogue;
    private final Factions factions;
    private final QuestFlows quests;
    private final EventAnswers events;
    private final Map<String, Sources> sources;
    private final Map<String, Map<String, String>> links;
    private final Map<String, String> names;
    private final Map<String, String> skills;

    SourceReader(Export export, Catalogue catalogue, RichText texts, Factions factions, QuestFlows quests, EventAnswers events) {
        this.catalogue = catalogue;
        this.factions = factions;
        this.quests = quests;
        this.events = events;
        sources = export.field("sources", Sources.class);
        reportWhatIsGone(export.bad());
        links = export.links("sources");
        names = export.sql(NAMES).query(Name.class).stream()
                .flatMap(name -> texts.plain(name.title).map(words -> new Name(name.path, words)).stream())
                .collect(toMap(Name::path, Name::title));
        skills = export.sql(SKILLS).query(Skill.class).stream().collect(toMap(Skill::ability, Skill::skill));
    }

    /** Each way may lack these. Without them, a way would seem to be for everybody, or certain. */
    private void reportWhatIsGone(BadRecords bad) {
        List<Route> all = sources.values().stream().flatMap(found -> found.used().stream()).toList();
        bad.reportIfNone("way that is only for some factions", all.stream().filter(route -> route.factions != null));
        bad.reportIfNone("way that only some versions of a quest have", all.stream().filter(route -> route.drawn != null));
        bad.reportIfNone("way that needs an answer in a quest", all.stream().filter(route -> route.choice != null));
        bad.reportIfNone("way that gives one of several things", all.stream().filter(route -> route.oneOf != null));
        bad.reportIfNone("unit in the army that a faction begins with", all.stream().filter(route -> "startingArmy".equals(route.when)));
    }

    Availability of(String path) {
        Sources found = sourcesOf(path);
        return new Availability(isTheStart(found.era), era(found.era), ways(path, found.used(), found.usedList()));
    }

    private Sources sourcesOf(String path) {
        return Optional.ofNullable(sources.get(path)).orElseThrow(() -> new IllegalStateException("does not say how to get it"));
    }

    /** The first Era for each faction, if it is not the same for all. */
    List<FactionEra> erasByFaction(String path) {
        Map<String, Integer> eras = Optional.ofNullable(sources.get(path)).map(Sources::eras).orElse(Map.of());
        if (Set.copyOf(eras.values()).size() < 2) {
            return List.of();
        }
        return eras.entrySet().stream().map(era -> new FactionEra(catalogue.withKey(era.getKey()), era.getValue()))
                .sorted(comparing(FactionEra::faction, Ref.BY_NAME)).toList();
    }

    /** Who can have it; an empty list means everybody. */
    List<Ref> onlyFor(String path) {
        return factions.onlyFor(factionsOf(path));
    }

    /**
     * Who can build it; an empty list means everybody. A City builds only what one of its ways opens. So a faction that none of them works
     * for is out, though the gate does not say so: the Necrophage never get what a Population of others brings.
     */
    List<Ref> buildersOf(String path) {
        boolean isLocked = sources.containsKey(path) && !sources.get(path).used().isEmpty();
        List<String> reached = reachedBy(path);
        return factions.onlyFor(factionsOf(path).stream().filter(faction -> !isLocked || reached.contains(faction)).toList());
    }

    /** The faction it belongs to: its own, or the only one that is given it. */
    Optional<Ref> ownerOf(String path) {
        List<String> takers = takersOf(path);
        return takers.size() == 1 ? factions.onlyFor(takers).stream().findFirst() : factions.ownerOf(path);
    }

    private List<String> factionsOf(String path) {
        List<String> open = factions.openTo(path);
        return open.isEmpty() ? takersOf(path) : open;
    }

    /** The factions that are given what is open to nobody by itself. */
    private List<String> takersOf(String path) {
        return factions.isGiven(path) ? reachedBy(path) : List.of();
    }

    /** The factions that one of its ways works for. */
    private List<String> reachedBy(String path) {
        return Stream.ofNullable(sources.get(path)).flatMap(found -> found.used().stream()).filter(Route::isForAFactionOfTheGame)
                .flatMap(route -> worksFor(route).stream()).distinct().toList();
    }

    /** A way that names no faction works for all of them. */
    private List<String> worksFor(Route route) {
        return route.factions == null ? factions.major() : route.factions;
    }

    /** Some things, such as what a councilor does, say nothing about it: then nothing keeps a faction from them. */
    boolean canBeHadBy(Ref faction, String path) {
        return Stream.of(factions.openTo(path), reachedBy(path)).allMatch(some -> some.isEmpty() || some.contains(faction.key()));
    }

    List<Giver> givers(String path) {
        Sources found = sourcesOf(path);
        List<Route> routes = found.used();
        String list = found.usedList();
        return IntStream.range(0, routes.size()).filter(index -> routes.get(index).isForAFactionOfTheGame())
                .mapToObj(index -> giver(routes.get(index), list + "[" + index + "]", links.getOrDefault(path, Map.of()))).toList();
    }

    private Giver giver(Route route, String place, Map<String, String> links) {
        List<Ref> closedBy = route.closedBy == null ? List.of() : catalogue.pages(links, place + ".closedBy[%d]", route.closedBy.size());
        List<String> worksFor = Optional.ofNullable(route.factions)
                .orElseThrow(() -> new IllegalStateException("does not say for whom " + place + " is"));
        return new Giver(route.kind, catalogue.at(links.get(place + ".key")), worksFor, closedBy);
    }

    private List<Source> ways(String path, List<Route> routes, String list) {
        Map<String, String> places = links.getOrDefault(path, Map.of());
        Map<String, List<String>> choices = IntStream.range(0, routes.size()).filter(index -> routes.get(index).choice != null).boxed()
                .collect(groupingBy(index -> places.getOrDefault(list + "[" + index + "].key", ""), mapping(index -> routes.get(index).choice, toList())));
        return IntStream.range(0, routes.size()).filter(index -> routes.get(index).isForAFactionOfTheGame() && !routes.get(index).isLoot())
                .mapToObj(index -> source(path, routes.get(index), list + "[" + index + "]", places, choices))
                .filter(SourceReader::saysSomething).distinct().toList();
    }

    /** Empty where every answer brings it. Then two ways are one. */
    private Optional<String> answer(String thing, Route route, @Nullable String from, Map<String, List<String>> choices) {
        if (route.kind.equals("event")) {
            return catalogue.at(thing).flatMap(ref -> events.thatGive(ref.key(), from));
        }
        return route.choice == null || from == null || quests.areAllAnswers(from, choices.get(from)) ? Optional.empty()
                : quests.words(from, route.choice);
    }

    /** The export marks some heroes as internal, also when a quest gives them. They have no page, and the way would say nothing. */
    private static boolean saysSomething(Source source) {
        return source.way() != Way.HERO_GEAR || source.from().isPresent();
    }

    /** What the game draws as loot. Only items have it, and most of them name the same few tables. */
    List<LootTable> loot(String path) {
        List<Route> routes = Optional.ofNullable(sources.get(path)).map(Sources::from).orElse(List.of());
        return IntStream.range(0, routes.size()).filter(index -> routes.get(index).isLoot())
                .mapToObj(index -> lootTable(routes.get(index).foundIn, "$.from[" + index + "]", links.get(path))).toList();
    }

    private static LootTable lootTable(List<Found> found, String place, Map<String, String> links) {
        return new LootTable(links.get(place + ".key"), found.stream().map(Found::place).distinct().toList(),
                IntStream.range(0, found.size()).filter(index -> found.get(index).key != null)
                        .mapToObj(index -> links.get(place + ".foundIn[" + index + "].key")).toList());
    }

    /** @param choices the answers that bring the thing, by the path of their quest */
    private Source source(String thing, Route route, String place, Map<String, String> links, Map<String, List<String>> choices) {
        String named = links.get(place + ".key");
        boolean isSkill = route.kind.equals("ability") && skills.containsKey(named);
        String key = isSkill ? skills.get(named) : named;
        Optional<Ref> from = Stream.of(key, links.get(place + ".pathMapper")).flatMap(path -> catalogue.at(path).stream()).findFirst();
        return new Source(isSkill ? Way.HERO_SKILL : way(route), from, from.isPresent() ? Optional.empty() : Optional.ofNullable(key).map(names::get),
                Optional.ofNullable(route.opens).map(word -> Json.word(Opens.values(), word)),
                era(route.era), Optional.ofNullable(route.step), answer(thing, route, named, choices), route.drawn != null,
                Boolean.TRUE.equals(route.oneOf), Boolean.TRUE.equals(route.oneOf) ? oneOf(named, thing) : Optional.empty(),
                route.factions == null ? List.of() : factions.onlyFor(route.factions));
    }

    private Optional<Integer> oneOf(@Nullable String quest, String thing) {
        return quests.find(quest).flatMap(found -> catalogue.at(thing).flatMap(ref -> found.oneOf(ref.key())));
    }

    private static Way way(Route route) {
        return "startingArmy".equals(route.when) ? Way.STARTING_ARMY : Json.word(Way.values(), route.kind);
    }

    /** The file writes the time before Era 1 as Era 0. */
    private static boolean isTheStart(@Nullable Integer era) {
        return era != null && era == 0;
    }

    private static Optional<Integer> era(@Nullable Integer era) {
        return Optional.ofNullable(era).filter(number -> number > 0);
    }
}
