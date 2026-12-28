package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import java.util.Map;

/** Each level of a District or an extractor is a record of its own, which names the next one. */
final class Levels {
    /** From each level to the one below it. */
    private final Map<String, String> below;

    Levels(Export export) {
        below = export.links("levelUp").entrySet().stream().filter(level -> level.getValue().containsKey("$.next"))
                .collect(toMap(level -> level.getValue().get("$.next"), Map.Entry::getKey, (first, _) -> first));
    }

    /** The first level, which is the record itself for all that is no higher one. */
    String first(String path) {
        String first = path;
        while (below.containsKey(first)) {
            first = below.get(first);
        }
        return first;
    }
}
