package ewshop.atelier;

import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * "Applies Vulnerable I to targeted Units": the game writes the name of a status without a link. Which status it means stands in the record of
 * the ability, so a name that the record does not know stays without one.
 */
final class StatusNames {
    private static final String NAMED = """
            WITH part AS (SELECT path AS ability, path FROM derived_links WHERE field = 'battleEffects'
                    UNION SELECT path, to_path FROM derived_links WHERE field = 'abilityEffects'),
                thing AS (SELECT ability AS path, ability FROM part
                    UNION SELECT skill.from_path, skill.to_path FROM derived_fields kind JOIN edges skill ON skill.from_path = kind.path
                    WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'heroSkill' AND skill.proof = 'proven')
            SELECT DISTINCT thing.path, named.to_path AS status FROM thing JOIN part USING (ability)
            JOIN derived_links named ON named.path = part.path AND named.field = 'battleEffects'
            """;

    private record Named(String path, String status) {}

    private final Map<String, Map<String, Ref>> byThing;

    StatusNames(Export export, Catalogue catalogue) {
        Map<String, Set<Ref>> statuses = export.sql(NAMED).query(Named.class).stream()
                .flatMap(named -> catalogue.at(named.status).filter(ref -> ref.kind() == Kind.STATUS).map(ref -> Map.entry(named.path, ref)).stream())
                .collect(groupingBy(Map.Entry::getKey, mapping(Map.Entry::getValue, toSet())));
        export.bad().reportIfNone("ability with a status in its record", statuses.keySet().stream());
        byThing = statuses.entrySet().stream().collect(toMap(Map.Entry::getKey, thing -> byName(thing.getValue())));
    }

    /** Of two with the same name nobody can tell which one a line means. */
    private static Map<String, Ref> byName(Set<Ref> statuses) {
        return statuses.stream().collect(groupingBy(Ref::name, collectingAndThen(toSet(), Set::copyOf))).entrySet().stream()
                .filter(name -> name.getValue().size() == 1).collect(toMap(Map.Entry::getKey, name -> name.getValue().iterator().next()));
    }

    List<EffectLine> linkedIn(String path, List<EffectLine> lines) {
        Map<String, Ref> statuses = byThing.getOrDefault(path, Map.of());
        if (statuses.isEmpty()) {
            return lines;
        }
        Pattern names = Pattern.compile(statuses.keySet().stream().sorted(Comparator.comparing(String::length).reversed()).map(Pattern::quote)
                .collect(joining("|", "(?<!\\w)(?:", ")(?!\\w)")));
        return lines.stream().map(line -> line.withText(line.text().stream().flatMap(piece -> linkedIn(piece, names, statuses).stream()).toList()))
                .toList();
    }

    private static List<Piece> linkedIn(Piece piece, Pattern names, Map<String, Ref> statuses) {
        String text = piece.text().orElse("");
        Matcher name = names.matcher(text);
        if (piece.link().isPresent() || !name.find()) {
            return List.of(piece);
        }
        var pieces = new ArrayList<Piece>();
        int end = 0;
        do {
            pieces.add(part(piece, text.substring(end, name.start()), Optional.empty()));
            pieces.add(part(piece, name.group(), Optional.of(statuses.get(name.group()))));
            end = name.end();
        } while (name.find());
        pieces.add(part(piece, text.substring(end), Optional.empty()));
        pieces.removeIf(part -> part.text().isEmpty());
        // The icon stood before the whole text.
        Piece first = pieces.getFirst();
        pieces.set(0, new Piece(first.text(), piece.icon(), first.link(), first.bold(), first.italic()));
        return pieces;
    }

    private static Piece part(Piece whole, String text, Optional<Ref> link) {
        return new Piece(Optional.of(text).filter(words -> !words.isEmpty()), Optional.empty(), link, whole.bold(), whole.italic());
    }
}
