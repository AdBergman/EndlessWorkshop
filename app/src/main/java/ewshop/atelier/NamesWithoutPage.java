package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Piece;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * What a page names and the site has no page for: the gauge and the leader of a faction, a game speed, a seat in the Council. Some Heroes and
 * Units only come in a quest or an event, and the game leaves them out of its own lists.
 */
final class NamesWithoutPage {
    private static final String NAMES = """
            SELECT path, title, description FROM names
            WHERE title IS NOT NULL AND (visibility = 'public'
              AND category IN ('LeaderDefinition', 'EmpireFactionGaugeDefinition', 'GameSpeedDefinition',
                               'EmpireFactionStateDefinition', 'CouncilSeatDefinition')
              OR path IN (SELECT to_path FROM derived_links
                          WHERE field IN ('questFlow', 'narrativeEvent') AND to_path IS NOT NULL AND place LIKE '%.records[%].key'))
            """;

    private record Named(String path, String title, @Nullable String description) {}

    private final RichText texts;
    private final Map<String, Named> byPath;

    NamesWithoutPage(Export export, RichText texts) {
        this.texts = texts;
        byPath = export.sql(NAMES).query(Named.class).stream().collect(toMap(Named::path, named -> named));
    }

    String name(@Nullable String path) {
        return find(path).orElseThrow(() -> new IllegalStateException("names something without a name: " + path));
    }

    Optional<String> find(@Nullable String path) {
        return Optional.ofNullable(byPath.get(path)).flatMap(named -> texts.plain(named.title));
    }

    Optional<List<Piece>> text(String path) {
        return Optional.ofNullable(byPath.get(path)).flatMap(named -> texts.read(named.description));
    }
}
