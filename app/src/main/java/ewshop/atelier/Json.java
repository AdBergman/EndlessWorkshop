package ewshop.atelier;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** The export keeps many of its values as JSON. A reader declares a small private record with the parts it needs. */
final class Json {
    /** A price of 180.5 is a mistake to report, not 180. */
    private static final JsonMapper MAPPER = JsonMapper.builder().disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT).build();

    private Json() {}

    static <T> T read(String value, Class<T> type) {
        return MAPPER.readValue(value, type);
    }
}
