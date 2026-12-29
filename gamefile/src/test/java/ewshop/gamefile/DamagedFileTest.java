package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.search.Search;
import ewshop.domain.GameData;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/** Damages the file in many places, one at a time. Whatever Atelier changes, the site starts and reports it. */
class DamagedFileTest {
    /** Some parts of the longest value of each field. */
    private static final String PLACES = """
            SELECT longest.path, longest.field, part.fullkey AS place, part.id
            FROM (SELECT path, field, value, max(length(value)) FROM derived_fields GROUP BY field) longest, json_tree(longest.value) part
            WHERE part.fullkey <> '$' AND part.id % 9 = 1
            """;
    private static final String TAKEN_AWAY = "UPDATE derived_fields SET value = json_remove(value, ?) WHERE path = ? AND field = ?";
    private static final String A_WORD = "UPDATE derived_fields SET value = json_set(value, ?, 'Oddity') WHERE path = ? AND field = ?";

    private record Place(String path, String field, String place, int id) {}

    @Test
    void theSiteStartsWithAnyPartTakenAwayOrReplacedWithAWord() {
        List<Place> places = database(TestGameFile.create()).sql(PLACES).query(Place.class).list();

        List<String> stops = places.parallelStream().flatMap(place -> Stream.of(TAKEN_AWAY, A_WORD).flatMap(damage -> stop(damage, place))).toList();

        System.out.println("damaged places: " + places.size());
        assertThat(places).hasSizeGreaterThan(50);
        assertThat(stops).isEmpty();
    }

    private static Stream<String> stop(String damage, Place place) {
        Path file = TestGameFile.create();
        try {
            database(file).sql(damage).params(place.place, place.path, place.field).update();
            GameData game = GameFile.read(file);
            Search.of(game, Codex.of(game));
            return Stream.empty();
        } catch (RuntimeException e) {
            return Stream.of(place + ": " + e);
        }
    }

    private static JdbcClient database(Path file) {
        return JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + file));
    }
}
