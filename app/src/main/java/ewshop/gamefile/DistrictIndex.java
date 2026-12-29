package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.summarizingInt;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.IntSummaryStatistics;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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

    /** @param to the highest level that has the tag */
    record HigherLevels(int from, int to, List<Ref> districts) {}

    private final Set<String> higherLevels;
    private final Map<String, Catalogue.Entry> byPath;
    private final Map<String, List<Catalogue.Entry>> byTag = new HashMap<>();
    private final Map<String, List<Catalogue.Entry>> byWords = new HashMap<>();
    /** Every level of these Districts, by the tags that it has inherited. */
    private final Map<String, List<String>> levelsByTag = new HashMap<>();
    private final Levels levels;
    private final Pattern anyWords;

    DistrictIndex(Export export, Catalogue catalogue, RichText texts, Levels levels) {
        this.levels = levels;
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
        export.links("inheritedEffects").forEach((level, links) -> {
            if (byPath.containsKey(levels.first(level))) {
                Set.copyOf(links.values()).forEach(tag -> levelsByTag.computeIfAbsent(tag, _ -> new ArrayList<>()).add(level));
            }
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

    /** Which levels of a District have inherited this tag. */
    Stream<Integer> levelsWith(String tag, String district) {
        return levelsByTag.getOrDefault(tag, List.of()).stream().filter(level -> levels.first(level).equals(district)).map(levels::number);
    }

    /** The Districts that get one of these tags with a higher level. Empty when a first level has one, for then the level says nothing. */
    Optional<HigherLevels> withTagsOfHigherLevels(Collection<String> tags) {
        Map<String, IntSummaryStatistics> numbers = tags.stream().flatMap(tag -> levelsByTag.getOrDefault(tag, List.of()).stream())
                .collect(groupingBy(levels::first, summarizingInt(levels::number)));
        Set<Integer> lowest = numbers.values().stream().map(IntSummaryStatistics::getMin).collect(toSet());
        if (lowest.isEmpty() || lowest.contains(1)) {
            return Optional.empty();
        }
        if (lowest.size() > 1) {
            throw new IllegalStateException("counts some Districts from another level on than others, and the site has no words for that");
        }
        return Optional.of(new HigherLevels(lowest.iterator().next(),
                numbers.values().stream().mapToInt(IntSummaryStatistics::getMax).max().orElseThrow(),
                numbers.keySet().stream().map(path -> byPath.get(path).ref()).sorted(Ref.BY_NAME).toList()));
    }

    /** Those that a line is about, such as "+2 Industry on Works Districts". */
    List<Ref> namedIn(EffectLine line) {
        return anyWords.matcher(line.words()).results().map(MatchResult::group).flatMap(words -> byWords.get(words).stream())
                .map(Catalogue.Entry::ref).distinct().sorted(Ref.BY_NAME).toList();
    }
}
