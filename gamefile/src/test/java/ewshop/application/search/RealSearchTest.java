package ewshop.application.search;

import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.gamefile.GameFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.UnaryOperator;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** How well a player finds the names of the real game. On a developer's machine only: the file is private. It prints no names. */
@EnabledIf("theRealFileIsHere")
class RealSearchTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    private static GameData game;
    private static Search search;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    static void readTheGame() {
        game = GameFile.read(FILE);
        search = Search.of(game, Codex.of(game));
    }

    @ParameterizedTest
    @CsvSource({"how do i get titanium,titanium", "how to get influence,influence", "titanium where,titanium", "what is fortification,fortification",
            "damage vs cavalry,cavalry", "damage against cavalry,cavalry"})
    void aWholeSentenceFindsWhatItIsAbout(String typed, String subject) {
        assertThat(find(typed)).isNotEmpty().first().extracting(hit -> (hit.ref().name() + " " + hit.line().orElse("")).toLowerCase(Locale.ROOT))
                .asString().contains(subject);
    }

    @Test
    void aNameIsAmongTheFirstFiveAlsoWithASlip() {
        var things = game.things();
        List<String> all = things.byKey().values().stream().filter(Thing::listed).map(thing -> thing.ref().name()).distinct().sorted().toList();
        List<String> names = IntStream.range(0, all.size()).filter(place -> place % 20 == 0).mapToObj(all::get).filter(name -> name.length() > 4).toList();
        var random = new Random(1);

        double whole = percentFound(names, name -> name);
        double fiveLetters = percentFound(names, name -> name.substring(0, 5));
        double withASlip = percentFound(names, name -> new StringBuilder(name).deleteCharAt(random.nextInt(name.length())).toString());
        System.out.printf("search: %d names, in the first five: whole %.0f%%, five letters %.0f%%, one letter left out %.0f%%%n",
                names.size(), whole, fiveLetters, withASlip);

        assertThat(whole).isEqualTo(100);
        assertThat(fiveLetters).isGreaterThan(80);
        assertThat(withASlip).isGreaterThan(90);
    }

    @Test
    void theCitiesPageHasEveryDistrictAndImprovementThatIsFound() {
        List<String> onThePage = game.cities().buildings().stream().map(building -> building.ref().key()).toList();
        var kinds = Set.of(Kind.DISTRICT, Kind.IMPROVEMENT);
        List<Ref> found = game.things().byKey().values().stream().filter(thing -> thing.listed() && kinds.contains(thing.ref().kind()))
                .flatMap(thing -> find(thing.ref().name()).stream()).map(Search.Hit::ref).filter(ref -> kinds.contains(ref.kind())).distinct().toList();

        assertThat(found).extracting(Ref::key).containsAll(onThePage);
        assertThat(found).filteredOn(ref -> !onThePage.contains(ref.key())).isEmpty();
    }

    /**
     * The front of the Codex and the search lead to the same lists. The page of the Cities has no row for two resources of a single faction, and
     * shows four improvements of single factions with the common one. The search shows two things that look the same once.
     */
    @Test
    void theFrontSaysAsManyAsTheSearchHas() {
        Map<String, Integer> front = Contents.of(game, search).kinds().stream().collect(toMap(Search.Count::kind, Search.Count::count));
        Map<String, Integer> found = front.keySet().stream().collect(toMap(kind -> kind, kind -> search.find("", Set.of(kind), 0, 0).all()));

        // Among the abilities, and no kind that the search knows.
        assertThat(front.remove("activeSkill")).isPositive().isLessThan(front.get("ability"));
        assertThat(found.remove("activeSkill")).isZero();
        assertThat(front.remove("resource")).isEqualTo(found.remove("resource") - 2);
        assertThat(front.remove("improvement")).isEqualTo(found.remove("improvement") - 4);
        for (String withTwins : List.of("ability", "status")) {
            assertThat(front.remove(withTwins)).isBetween(found.get(withTwins), found.remove(withTwins) + 4);
        }
        assertThat(front).isEqualTo(found);
    }

    /** Whatever a player types, a name that is there stands before what only has the letters somewhere. */
    @ParameterizedTest
    @CsvSource({"slowd,slowed", "blindd,blinded", "terran,terrain", "imobile,immobile", "how do I get rid of immobile,immobile",
            "who can build an observatory,observatory"})
    void aSlipOrAQuestionFindsTheName(String typed, String name) {
        assertThat(find(typed)).filteredOn(hit -> hit.ref().name().toLowerCase(Locale.ROOT).startsWith(name)).isNotEmpty()
                .first().satisfies(hit -> assertThat(find(typed).indexOf(hit)).isLessThan(3));
    }

    /** The number that is said, the numbers by kind and the hits that are sent, for questions with few and with many hits. */
    @ParameterizedTest
    @ValueSource(strings = {"approval", "army", "unit", "shield", "slowed", "dust", "titanium", "necrophage", "guard", "public opinion"})
    void theNumberSaidIsTheNumberOfHits(String typed) {
        Search.Found first = search.find(typed, Set.of(), 0, 100);
        List<Search.Hit> all = Stream.iterate(0, from -> from < first.all(), from -> from + 100)
                .flatMap(from -> search.find(typed, Set.of(), from, 100).hits().stream()).toList();

        assertThat(all).hasSize(first.all()).doesNotHaveDuplicates();
        assertThat(first.kinds()).allSatisfy(kind ->
                assertThat(search.find(typed, Set.of(kind.kind()), 0, first.all()).hits()).hasSize(kind.count()));
        assertThat(first.kinds().stream().mapToInt(Search.Count::count).sum()).isEqualTo(first.all());
    }

    private static double percentFound(List<String> names, UnaryOperator<String> typing) {
        long found = names.stream().filter(name -> find(typing.apply(name)).stream().limit(5).anyMatch(hit -> hit.ref().name().equals(name))).count();
        return 100.0 * found / names.size();
    }

    private static List<Search.Hit> find(String typed) {
        return search.find(typed, Set.of(), 0, 20).hits();
    }
}
