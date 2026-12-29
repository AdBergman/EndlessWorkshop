package ewshop.application.old;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.util.Map;
import java.util.Properties;
import java.util.stream.Collectors;

/** What only the old site or an older version of the game knew, kept beside this class for the links that still say it. */
final class SavedList {

    private SavedList() {}

    static Map<String, String> read(String fileName) {
        var list = new Properties();
        try (var file = new InputStreamReader(SavedList.class.getResourceAsStream(fileName), UTF_8)) {
            list.load(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return list.stringPropertyNames().stream().collect(Collectors.toUnmodifiableMap(key -> key, list::getProperty));
    }
}
