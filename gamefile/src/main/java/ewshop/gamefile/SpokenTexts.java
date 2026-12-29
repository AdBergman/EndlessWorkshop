package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;

import ewshop.domain.Piece;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;

/** What people say in quests and events, by the key of the text. A name that only the running game knows leaves a gap in the sentence. */
final class SpokenTexts {
    private static final String TEXTS = "SELECT text_key AS key, text FROM texts WHERE ordinal = 0 AND unfinished = 0";
    private static final Pattern HOLE = Pattern.compile("\\{\\d+}");
    private static final String GAP = "…";

    private record Text(String key, String text) {}

    private final RichText texts;
    private final Map<String, String> byKey;

    SpokenTexts(Export export, RichText texts) {
        this.texts = texts;
        byKey = export.sql(TEXTS).query(Text.class).stream().collect(toMap(Text::key, Text::text, (first, _) -> first));
    }

    Optional<List<Piece>> read(@Nullable String key) {
        return Optional.ofNullable(key).map(byKey::get).flatMap(text -> texts.read(HOLE.matcher(text).replaceAll(GAP)));
    }

    /** As the file has it, with its marks. */
    Optional<String> written(@Nullable String key) {
        return Optional.ofNullable(key).map(byKey::get);
    }

    /** A name, or a word on a button. */
    Optional<String> plain(@Nullable String key) {
        return Optional.ofNullable(key).map(byKey::get).flatMap(texts::plain);
    }
}
