package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;

import java.util.Arrays;
import java.util.Map;
import java.util.Optional;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** The export keeps many of its values as JSON. A reader declares a small private record with the parts it needs. */
final class Json {
    /** A price of 180.5 is a mistake to report, not 180. */
    private static final JsonMapper MAPPER = JsonMapper.builder().disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT).build();

    private Json() {}

    /** One of our own words for a word of the export. */
    static <E extends Enum<E>> E word(E[] all, String word) {
        return word(Arrays.stream(all).collect(toMap(E::toString, one -> one)), word);
    }

    static <T> T word(Map<String, T> ours, String word) {
        return Optional.ofNullable(ours.get(word)).orElseThrow(() -> new IllegalArgumentException("The site does not know the word " + word));
    }

    static <T> T read(String value, Class<T> type) {
        return MAPPER.readValue(value, type);
    }
}
