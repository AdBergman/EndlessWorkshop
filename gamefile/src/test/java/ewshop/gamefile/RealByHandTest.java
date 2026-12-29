package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.hint.Hints;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.gamefile.ByHand.OtherName;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Whatever a person has written about the game's texts still fits the real file. A line that fails here has to be decided anew. */
@EnabledIf("theRealFileIsHere")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RealByHandTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");
    private static final Path GAME_WORDS = Path.of("..", "frontend", "src", "game", "gameWords.json");

    private final JdbcClient database = JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:file:" + FILE + "?immutable=1&open_mode=1"));
    private GameData game;
    private Map<String, String> descriptions;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    void read() {
        game = GameFile.read(FILE);
        descriptions = database.sql("SELECT key, description FROM names WHERE description IS NOT NULL").query((row, _) ->
                Map.entry(row.getString("key"), row.getString("description"))).stream()
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    @Test
    void someTextsStillHaveTheOtherName() {
        for (OtherName one : ByHand.OTHER_NAMES) {
            int texts = database.sql("SELECT count(*) FROM texts WHERE unfinished = 0 AND instr(text, :name) > 0").param("name", one.inTexts())
                    .query(Integer.class).single();
            assertThat(texts).as(one.inTexts()).isPositive();
            assertThat(one.keys()).allSatisfy(key -> assertThat(thing(key).ref().name()).doesNotContain(one.inTexts()));
        }
    }

    @Test
    void noTextOfTheSiteHasTheOtherName() {
        List<String> all = game.things().byKey().values().stream().flatMap(thing -> Stream.of(thing.text().stream(), thing.lore().stream(),
                thing.effects().stream().map(EffectLine::text)).flatMap(texts -> texts)).map(EffectLine::words).toList();

        assertThat(all).allSatisfy(text -> assertThat(ByHand.OTHER_NAMES).noneMatch(one -> text.contains(one.inTexts())));
    }

    @Test
    void theExplanationsOutOfDateStillSayWhatIsNotTrue() {
        ByHand.OUT_OF_DATE.forEach((key, one) -> {
            assertThat(game.codex().inTheGame().get(thing(key).ref()).outOfDate().map(EffectLine::words)).hasValueSatisfying(
                    text -> assertThat(text).contains(one.says()));
            assertThat(thing(key).text().map(EffectLine::words)).hasValueSatisfying(text -> assertThat(text).doesNotContain(one.says()));
            // A link to something that is gone would be plain text.
            assertThat(thing(key).text().orElseThrow().stream().flatMap(piece -> piece.link().stream())).hasSize(one.instead().split("<a=", -1).length - 1);
        });
    }

    @Test
    void theTalesAreStillThere() {
        assertThat(ByHand.ONLY_A_TALE).allSatisfy(key -> {
            assertThat(descriptions.get(key)).isNotBlank().doesNotContain("\n");
            assertThat(thing(key).text()).isEqualTo(thing(key).lore()).isPresent();
            assertThat(thing(key).effects()).isNotEmpty();
        });
        assertThat(ByHand.A_TALE_FIRST).allSatisfy(key -> {
            assertThat(descriptions.get(key).lines()).hasSize(2);
            assertThat(thing(key).text().map(EffectLine::words)).hasValueSatisfying(text -> assertThat(text).startsWith("Enables "));
        });
    }

    /** The frontend makes links of these words, where the game's lines have none. */
    @Test
    void theGameExplainsTheWordsOfThePages() {
        Map<String, JsonNode> words = JsonMapper.shared().readTree(GAME_WORDS.toFile()).propertyStream()
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue));

        assertThat(words).isNotEmpty().allSatisfy((key, word) -> {
            assertThat(thing(key).ref()).isEqualTo(new Ref(Kind.TERM, key, word.get("name").asString()));
            assertThat(thing(key).text()).isPresent();
        });
    }

    /** Of some things the export has nothing but the name. */
    @Test
    void almostEveryHintSaysWhatAThingDoesOrWhereItComesFrom() {
        var hints = Hints.of(game, Codex.of(game));
        List<String> silent = game.things().byKey().values().stream().filter(Thing::listed)
                .flatMap(thing -> hints.find(thing.ref().key()).stream())
                .filter(hint -> hint.effects().isEmpty() && hint.text().isEmpty() && hint.never().isEmpty() && hint.from().isEmpty())
                .map(hint -> hint.ref().toString()).toList();

        assertThat(silent).hasSizeLessThan(30);
    }

    private Thing thing(String key) {
        return game.things().find(key).orElseThrow(() -> new AssertionError("no page for " + key));
    }
}
