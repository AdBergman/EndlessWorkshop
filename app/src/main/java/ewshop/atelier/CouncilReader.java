package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.codex.CouncilPeople;
import ewshop.core.codex.CouncilPeople.HeroOfAQuest;
import ewshop.core.codex.CouncilPeople.RandomNotables;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what kind of Councilor an effect makes, and who else has it than those with a page: their relations say it already. */
final class CouncilReader {
    private static final String FIELD = "councilorSources";
    private static final String ERAS = """
            SELECT path, value ->> '$.index' AS number FROM derived_fields WHERE field = 'eraIndex' AND number IS NOT NULL
            """;
    /**
     * The kind of a Councilor has the name of a seat. The game's inner word for it is not always the one that players see: its Development is
     * the Economic Councilor.
     */
    private static final String SEATS = """
            SELECT effect.key AS effect, seat.text AS seat FROM derived_fields effect
            JOIN texts seat ON seat.text_key = effect.value ->> '$.title' AND seat.ordinal = 0 AND seat.unfinished = 0
            WHERE effect.field = 'councilSeat'
            """;
    /** The only way in which the game compares the Era so far. */
    private static final String FROM_THIS_ERA_ON = "This Era or later";

    /** @param heroes and elders and Notables: their keys, and links say who they are */
    private record Sources(@Nullable List<Pool> random, @Nullable List<String> heroes) {}

    private record Pool(String comparison, @Nullable Asked factions) {}

    /** What is asked of the empire, and of the Notable. */
    private record Asked(@Nullable String empireTrait, boolean empireHas, @Nullable String notableAffinity, boolean notableHas, String needs) {
        boolean bothOfIt() {
            return empireHas && notableHas && needs.equals("both");
        }

        boolean notBothOfIt() {
            return !empireHas && !notableHas && needs.equals("either");
        }
    }

    private record Era(String path, int number) {}

    private record Seat(String effect, String seat) {}

    private final Export export;
    private final Catalogue catalogue;
    private final Factions factions;
    private final SourceReader sources;
    private final NamesWithoutPage names;

    CouncilReader(Export export, Catalogue catalogue, Factions factions, SourceReader sources, NamesWithoutPage names) {
        this.export = export;
        this.catalogue = catalogue;
        this.factions = factions;
        this.sources = sources;
        this.names = names;
    }

    /** "Economic Councilor", by the key of the effect. */
    static Map<String, String> kindsOfCouncilor(Export export) {
        export.needs("councilSeat");
        return export.sql(SEATS).query(Seat.class).stream().collect(toMap(Seat::effect, Seat::seat));
    }

    /** By the effect. One that only people with a page have is not here. */
    Map<Ref, CouncilPeople> read() {
        Map<String, Sources> all = export.field(FIELD, Sources.class);
        Map<String, Map<String, String>> links = export.links(FIELD);
        Map<String, Integer> eras = export.sql(ERAS).query(Era.class).stream().collect(toMap(Era::path, Era::number));
        Set<Ref> quests = new HashSet<>(catalogue.listed(Kind.QUEST).stream().map(Catalogue.Entry::ref).toList());
        export.bad().reportIfNone("random Notable for the Council", all.values().stream().flatMap(found -> some(found.random)));
        return all.entrySet().stream()
                .flatMap(found -> catalogue.at(found.getKey()).stream().flatMap(effect -> export.bad()
                        .leaveOutIfBad(found.getKey(), "who has it in the Council",
                                () -> people(found.getValue(), links.getOrDefault(found.getKey(), Map.of()), eras, quests)).stream()
                        .filter(people -> !people.random().isEmpty() || !people.heroes().isEmpty()).map(people -> Map.entry(effect, people))))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private CouncilPeople people(Sources found, Map<String, String> links, Map<String, Integer> eras, Set<Ref> quests) {
        List<Pool> pools = some(found.random).toList();
        List<RandomNotables> random = IntStream.range(0, pools.size())
                .mapToObj(index -> notables(pools.get(index), "$.random[" + index + "]", links, eras)).distinct().toList();
        List<HeroOfAQuest> heroes = IntStream.range(0, (int) some(found.heroes).count()).mapToObj(index -> links.get("$.heroes[" + index + "]"))
                .filter(path -> path != null && catalogue.at(path).isEmpty()).flatMap(this::fromQuests)
                .filter(hero -> quests.contains(hero.quest())).toList();
        return new CouncilPeople(random, heroes.stream().filter(hero -> isTheFirst(hero, heroes)).toList());
    }

    /** A road of the story after a failure can have the same quest once more. */
    private static boolean isTheFirst(HeroOfAQuest hero, List<HeroOfAQuest> all) {
        return hero == all.stream().filter(other -> other.name().equals(hero.name()) && other.quest().name().equals(hero.quest().name())
                && other.answer().equals(hero.answer())).findFirst().orElseThrow();
    }

    private RandomNotables notables(Pool pool, String place, Map<String, String> links, Map<String, Integer> eras) {
        if (!pool.comparison.equals(FROM_THIS_ERA_ON)) {
            throw new IllegalArgumentException("The site does not know the Eras " + pool.comparison);
        }
        int era = Optional.ofNullable(eras.get(links.get(place + ".era"))).orElseThrow(() -> new IllegalStateException("names no Era at " + place));
        if (pool.factions == null) {
            return new RandomNotables(era, Optional.empty(), Optional.empty());
        }
        Ref faction = factionOf(links, place + ".factions");
        if (!pool.factions.bothOfIt() && !pool.factions.notBothOfIt()) {
            throw new IllegalArgumentException("The site has no words for " + pool.factions);
        }
        return pool.factions.bothOfIt() ? new RandomNotables(era, Optional.of(faction), Optional.empty())
                : new RandomNotables(era, Optional.empty(), Optional.of(faction));
    }

    /** The only one that begins with the Affinity which is asked of the empire and of the Notable. */
    private Ref factionOf(Map<String, String> links, String place) {
        String affinity = links.get(place + ".empireTrait");
        List<String> withIt = affinity == null || !affinity.equals(links.get(place + ".notableAffinity")) ? List.of() : factions.withTrait(affinity);
        if (withIt.size() != 1) {
            throw new IllegalStateException("does not name one faction at " + place);
        }
        return catalogue.withKey(withIt.getFirst());
    }

    private Stream<HeroOfAQuest> fromQuests(String hero) {
        return names.find(hero).stream().flatMap(name -> sources.of(hero).ways().stream()
                .flatMap(way -> way.from().stream().map(quest -> new HeroOfAQuest(name, quest, way.answer()))));
    }

    private static <T> Stream<T> some(@Nullable List<T> all) {
        return Stream.ofNullable(all).flatMap(List::stream);
    }
}
