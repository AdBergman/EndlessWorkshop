package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Building;
import ewshop.core.Completeness;
import ewshop.core.District;
import ewshop.core.EffectLine;
import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Technology;
import ewshop.core.Thing;
import ewshop.core.Unit;
import ewshop.core.Yield;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/**
 * All readers against Atelier's real file, on a developer's machine only: the file is private and never on the build server. It prints
 * counts, and no text of the game unless something is wrong with it.
 */
@EnabledIf("theRealFileIsHere")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RealGameFileTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");
    /** A tag, a hole, an icon, a text key, a key of a record or the mark of a draft. */
    private static final Pattern RAW = Pattern.compile("[<>{}\\[\\]]|%\\p{Upper}|\\w_\\w|TBD");
    /** A name from inside the game, or two words without a space. Some of the game's texts have such a name rightly, but no page so far. */
    private static final Pattern INNER_NAME = Pattern.compile("\\b\\p{Lu}[\\p{Ll}\\d]+\\p{Lu}");

    private final Export export = new Export(
            JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:file:" + FILE + "?immutable=1&open_mode=1")), new BadRecords());
    private GameData game;
    private List<String> inBrackets;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    void read() {
        game = GameFile.read(FILE);
        inBrackets = export.sql("SELECT '[' || token || ']' FROM tokens WHERE print = 'asWritten'").query(String.class).stream()
                .map(token -> token.replaceAll("</?i>", "")).toList();
    }

    @Test
    void everyRecordCanBeRead() {
        System.out.println("things with a page " + countByKind(game.things().byKey().values()));
        System.out.println("of these listed " + countByKind(game.things().byKey().values().stream().filter(Thing::listed).toList()));

        assertThat(game.leftOut()).isEmpty();
        assertThat(game.noUseFor().values()).anyMatch(yields -> !yields.isEmpty());
    }

    @Test
    void theUnitsAreComplete() {
        List<Unit> units = game.units().units();
        System.out.printf("units: %d, abilities %d, without combat %d, without upkeep %d%n", units.size(), game.units().abilities().size(),
                units.stream().filter(unit -> unit.combat() == null).count(), units.stream().filter(unit -> unit.upkeep() == null).count());

        assertThat(units).hasSameSizeAs(game.things().byKey().values().stream()
                .filter(thing -> thing.listed() && thing.ref().kind() == Kind.UNIT).toList());
        assertThat(Completeness.missingIn(game)).isEmpty();
    }

    @Test
    void theTechnologiesAreComplete() {
        List<Technology> technologies = game.technologies().technologies();
        System.out.printf("technologies: %d, with an Era %d, for everybody %d, unlocks %d, price lists %d%n", technologies.size(),
                technologies.stream().filter(technology -> technology.era().isPresent()).count(),
                technologies.stream().filter(technology -> technology.onlyFor().isEmpty()).count(),
                technologies.stream().mapToInt(technology -> technology.unlocks().size()).sum(), game.technologies().priceLists().size());

        assertThat(technologies).hasSameSizeAs(game.things().byKey().values().stream()
                .filter(thing -> thing.listed() && thing.ref().kind() == Kind.TECHNOLOGY).toList());
        assertThat(technologies).noneMatch(technology ->
                technology.unlocks().isEmpty() && technology.gives().isEmpty() && technology.effects().isEmpty());
    }

    @Test
    void theCitiesAreComplete() {
        List<District> districts = game.cities().districts();
        List<Building> improvements = game.cities().improvements();
        System.out.printf("cities: %d Districts, %d with a growing price, %d with a level 2, %d with a level 3; %d improvements, %d resources%n",
                districts.size(), districts.stream().filter(one -> one.building().costs().stream().anyMatch(cost -> cost.rule().isPresent())).count(),
                districts.stream().filter(one -> !one.levels().isEmpty()).count(), districts.stream().filter(one -> one.levels().size() > 1).count(),
                improvements.size(), game.cities().resources().size());

        assertThat(improvements).hasSameSizeAs(game.things().byKey().values().stream()
                .filter(thing -> thing.listed() && thing.ref().kind() == Kind.IMPROVEMENT).toList());
        assertThat(districts).isNotEmpty().allMatch(one -> one.levels().size() < 3);
        assertThat(game.cities().resources()).isNotEmpty().noneMatch(resource -> resource.marketPrice() == null)
                .noneMatch(resource -> resource.marketPrice().atStock().isEmpty()).anyMatch(resource -> !resource.givenBy().isEmpty());
        assertThat(districts.stream().flatMap(one -> one.adjacency().stream())).isNotEmpty()
                .allMatch(one -> one.of().isPresent() && one.amount().isPresent());
        assertThat(districts.stream().flatMap(one -> one.building().yields().stream())).anyMatch(Yield::perLevel).anyMatch(one -> !one.districts().isEmpty());
        assertThat(districts.stream().flatMap(one -> one.building().costs().stream()).flatMap(cost -> cost.grows().stream())).hasSizeGreaterThan(20);
        assertThat(districts.stream().flatMap(RealGameFileTest::onlyOnThePage).map(RealGameFileTest::words).filter(this::isRaw)).isEmpty();
    }

    /** What a District says that is not in its tooltip. */
    private static Stream<List<Piece>> onlyOnThePage(District district) {
        Stream<List<Piece>> placement = district.placement().stream().map(District.Rule::text).filter(Objects::nonNull);
        return Stream.concat(placement, district.levels().stream().flatMap(level -> level.adds().stream()).map(EffectLine::text));
    }

    @Test
    void noPageShowsRawMarkup() {
        Collection<Thing> things = game.things().byKey().values();
        List<String> names = things.stream().map(thing -> thing.ref().name()).toList();
        List<String> texts = things.stream().flatMap(thing -> Stream.concat(thing.text().stream(), thing.effects().stream().map(EffectLine::text)))
                .map(RealGameFileTest::words).toList();
        System.out.println("shown: " + names.size() + " names and " + texts.size() + " texts and lines");

        assertThat(Stream.concat(names.stream(), texts.stream()).filter(text -> isRaw(text) || INNER_NAME.matcher(text).find())).isEmpty();
    }

    /** Wider than what the site shows today: every line of text in the file, and every line that Atelier made. */
    @Test
    void everyTextOfTheGameIsReadyToPrintOrStaysAway() {
        var tokens = Token.read(export);
        var texts = new RichText(tokens, new Catalogue(export, new RichText(tokens, Map.of())).byKey());
        List<String> written = export.sql("""
                SELECT text FROM texts WHERE text IS NOT NULL AND unfinished = 0
                UNION ALL
                SELECT coalesce(line.value ->> '$.words', line.value ->> '$.text') FROM derived_fields field, json_each(field.value) line
                WHERE field.field = 'tooltipLines' AND coalesce(line.value ->> '$.words', line.value ->> '$.text') IS NOT NULL
                """).query(String.class).list();
        List<List<Piece>> ready = written.stream().map(texts::read).flatMap(Optional::stream).toList();
        List<Piece> pieces = ready.stream().flatMap(List::stream).toList();
        System.out.printf("all texts: %d, ready %d in %d pieces, with %d links and %d icons; %d stay away, %d of them with a hole%n", written.size(),
                ready.size(), pieces.size(), pieces.stream().filter(piece -> piece.link().isPresent()).count(),
                pieces.stream().filter(piece -> piece.icon().isPresent()).count(), written.size() - ready.size(),
                written.stream().filter(text -> text.contains("{")).count());

        assertThat(ready.stream().map(RealGameFileTest::words).filter(this::isRaw)).isEmpty();
    }

    private static Map<String, Long> countByKind(Collection<Thing> things) {
        Map<String, Long> counts = new TreeMap<>(things.stream().collect(Collectors.groupingBy(thing -> thing.ref().kind().toString(), Collectors.counting())));
        counts.put("ALL", (long) things.size());
        return counts;
    }

    private static String words(List<Piece> pieces) {
        return pieces.stream().flatMap(piece -> piece.text().stream()).collect(Collectors.joining());
    }

    /** Some brackets belong to the text: a leader who growls. */
    private boolean isRaw(String text) {
        String rest = text;
        for (String sound : inBrackets) {
            rest = rest.replace(sound, "");
        }
        return RAW.matcher(rest).find();
    }
}
