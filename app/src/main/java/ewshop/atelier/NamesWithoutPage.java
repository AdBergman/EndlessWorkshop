package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Piece;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** What a page names and the site has no page for: the gauge and the leader of a faction, a seat in the Council, a game speed. */
final class NamesWithoutPage {
    private static final String NAMES = """
            SELECT path, title, description FROM names
            WHERE visibility = 'public' AND title IS NOT NULL
              AND category IN ('LeaderDefinition', 'EmpireFactionGaugeDefinition', 'CouncilSeatDefinition', 'GameSpeedDefinition',
                               'EmpireFactionStateDefinition')
            """;

    private record Named(String path, String title, @Nullable String description) {}

    private final RichText texts;
    private final Map<String, Named> byPath;

    NamesWithoutPage(Export export, RichText texts) {
        this.texts = texts;
        byPath = export.sql(NAMES).query(Named.class).stream().collect(toMap(Named::path, named -> named));
    }

    String name(@Nullable String path) {
        return Optional.ofNullable(byPath.get(path)).flatMap(named -> texts.plain(named.title))
                .orElseThrow(() -> new IllegalStateException("names something without a name: " + path));
    }

    Optional<List<Piece>> text(String path) {
        return Optional.ofNullable(byPath.get(path)).flatMap(named -> texts.read(named.description));
    }
}
