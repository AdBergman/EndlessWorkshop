package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Ref;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** The Districts with a page, by their tags and by what the game's lines call them. */
final class DistrictIndex {
    /** A tag has a text under its own key: "Works", or "Works Districts" for a tag that the Sand Fabrik has too. */
    private static final String TAGS = """
            SELECT own.from_path AS district, own.to_path AS tag, texts.text AS words
            FROM edges own
            LEFT JOIN texts ON texts.text_key = '%' || own.to_key AND texts.ordinal = 0 AND texts.unfinished = 0
                AND own.to_category = 'DistrictTagDescriptors'
            WHERE own.json_pointer LIKE '/OwnDescriptorReferences/%' AND own.proof = 'proven' AND own.to_path IS NOT NULL
            """;

    private record Tag(String district, String tag, @Nullable String words) {}

    private final Set<String> higherLevels;
    private final Map<String, Catalogue.Entry> byPath;
    private final Map<String, List<Catalogue.Entry>> byTag = new HashMap<>();
    private final Map<String, List<Catalogue.Entry>> byWords = new HashMap<>();
    private final Pattern anyWords;

    DistrictIndex(Export export, Catalogue catalogue, RichText texts) {
        higherLevels = export.links("levelUp").values().stream().flatMap(links -> Stream.ofNullable(links.get("$.next"))).collect(toSet());
        byPath = catalogue.all().stream()
                .filter(entry -> entry.listed() && entry.ref().kind() == Kind.DISTRICT && !higherLevels.contains(entry.path()))
                .collect(toMap(Catalogue.Entry::path, entry -> entry));
        byPath.values().forEach(entry -> add(byWords, entry.ref().name(), entry));
        export.sql(TAGS).query(Tag.class).stream().filter(tag -> byPath.containsKey(tag.district)).forEach(tag -> {
            Catalogue.Entry district = byPath.get(tag.district);
            add(byTag, tag.tag, district);
            texts.plain(tag.words).ifPresent(words -> add(byWords, words, district));
        });
        anyWords = Pattern.compile(byWords.keySet().stream().sorted(comparing(String::length).reversed()).map(Pattern::quote)
                .collect(joining("|", "(?<![\\p{L}\\d'’])(", ")(?![\\p{L}\\d'’])")));
    }

    private static void add(Map<String, List<Catalogue.Entry>> districts, String by, Catalogue.Entry district) {
        List<Catalogue.Entry> found = districts.computeIfAbsent(by, _ -> new ArrayList<>());
        if (!found.contains(district)) {
            found.add(district);
        }
    }

    /** At their first level. The higher ones are no Districts of their own. */
    Collection<Catalogue.Entry> all() {
        return byPath.values();
    }

    boolean isHigherLevel(String path) {
        return higherLevels.contains(path);
    }

    List<Catalogue.Entry> withTag(@Nullable String tag) {
        return byTag.getOrDefault(tag, List.of());
    }

    /** Those that a line is about, such as "+2 Industry on Works Districts". */
    List<Ref> namedIn(EffectLine line) {
        return anyWords.matcher(line.words()).results().map(MatchResult::group).flatMap(words -> byWords.get(words).stream())
                .map(Catalogue.Entry::ref).distinct().sorted(Ref.BY_NAME).toList();
    }
}
