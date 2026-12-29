package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toSet;
import static java.util.stream.Collectors.toUnmodifiableSet;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * Tells which actions are powers of a faction. The export calls only those of one window so. The others are actions like any other for it, and
 * what unlocks them says that not everybody has them. The game has several records of one action, and what is true of one is true of all.
 */
final class FactionPowerReader {
    private static final String ACTIONS = """
            SELECT kind.path, same.value ->> '$.path' AS other
            FROM derived_fields kind
                LEFT JOIN derived_fields others ON others.path = kind.path AND others.field = 'sameAction'
                LEFT JOIN json_each(others.value) same
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' IN ('action', 'constructionAction', 'factionAction')
            """;

    /** Who can have what unlocks something: a technology says it itself, a trait and an affinity stand with the faction. */
    private static final String HOLDERS = """
            SELECT gate.path AS of, faction.key AS by
            FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate' AND faction.value AND gate.path IN (SELECT path FROM derived_fields WHERE field = 'gives')
            UNION
            SELECT to_path, from_key FROM edges
            WHERE proof = 'proven' AND from_category = 'FactionDefinition'
              AND (json_pointer LIKE '/TraitReferences/%' OR json_pointer LIKE '/FactionAffinityReference/%')
            """;

    private static final String FACTIONS = """
            SELECT DISTINCT faction.key FROM derived_fields gate, json_each(gate.value, '$.factions') faction WHERE gate.field = 'factionGate'
            """;

    /** These records are named by the faction whose action they are: FactionActionType, the end of the faction's key, and the action. */
    private static final String NAMED = """
            SELECT action.path AS of, faction.path AS by
            FROM derived_fields action
                JOIN derived_fields faction ON faction.category = 'FactionDefinition' AND faction.field = 'recordKind'
                    AND instr(action.key, 'FactionActionType' || substr(faction.key, length('Faction_') + 1) || '_') = 1
            WHERE action.category = 'FactionActionUIMappers' AND action.field = 'recordKind'
            """;

    /** Titles of a gauge that stand among the actions: nothing gives them, and the game says nothing about them. */
    private static final String ONLY_TITLES = """
            SELECT action.path FROM derived_fields action
                JOIN derived_fields shown ON shown.path = action.path AND shown.field = 'displayText'
            WHERE action.field = 'factionAction' AND shown.value ->> '$.description' IS NULL
              AND action.path NOT IN (SELECT to_path FROM derived_links WHERE field = 'gives' AND to_path IS NOT NULL)
            """;

    private static final String NAMED_BY_FACTION = "FactionActionUIMappers/";
    private static final String TECHNOLOGY = "TechnologyDefinition";

    record Link(String by, String of) {}

    private record Same(String path, @Nullable String other) {}

    private final Set<String> powers = new TreeSet<>();
    private final Set<String> notListed;
    private final List<Link> owners;

    FactionPowerReader(Export export) {
        Map<String, Set<String>> records = export.sql(ACTIONS).query(Same.class).stream().collect(groupingBy(Same::path, TreeMap::new,
                mapping(Same::other, toSet())));
        Map<String, Set<String>> unlockers = byThing(export.sql(RelationReader.ACTIONS).query(Link.class).list());
        Map<String, Set<String>> holders = byThing(export.sql(HOLDERS).query(Link.class).list());
        Map<String, Set<String>> named = byThing(export.sql(NAMED).query(Link.class).list());
        Set<String> everybody = export.sql(FACTIONS).query(String.class).stream().collect(toUnmodifiableSet());

        var links = new LinkedHashSet<Link>();
        records.forEach((path, others) -> {
            List<String> all = Stream.concat(Stream.of(path), others.stream().filter(Objects::nonNull)).sorted().toList();
            Set<String> by = of(all, unlockers);
            boolean isPower = by.isEmpty() ? all.stream().anyMatch(one -> one.startsWith(NAMED_BY_FACTION)) : !isForAll(by, holders, everybody);
            if (isPower) {
                powers.add(path);
                (by.isEmpty() ? of(all, named) : by).forEach(owner -> links.add(new Link(owner, path)));
            }
        });
        owners = List.copyOf(links);
        Stream<String> second = records.entrySet().stream().filter(one -> one.getKey().startsWith(NAMED_BY_FACTION))
                .filter(one -> one.getValue().stream().anyMatch(Objects::nonNull)).map(Map.Entry::getKey);
        notListed = Stream.concat(second, export.sql(ONLY_TITLES).query(String.class).stream()).collect(toUnmodifiableSet());
    }

    /** @return whether only some factions can do this, by its path */
    boolean isPower(String path) {
        return powers.contains(path);
    }

    /** Another record of a listed action, or none at all. */
    boolean isNotListed(String path) {
        return notListed.contains(path);
    }

    /** What unlocks a power, for each record of it. Where nothing does, the faction that its name says. */
    List<Link> owners() {
        return owners;
    }

    /** A technology that says nothing about factions is for all of them. */
    private static boolean isForAll(Set<String> unlockers, Map<String, Set<String>> holders, Set<String> everybody) {
        return unlockers.stream().anyMatch(one -> one.startsWith(TECHNOLOGY) && !holders.containsKey(one))
                || !everybody.isEmpty() && of(unlockers, holders).containsAll(everybody);
    }

    private static Set<String> of(Collection<String> things, Map<String, Set<String>> all) {
        return things.stream().flatMap(thing -> all.getOrDefault(thing, Set.of()).stream()).collect(toSet());
    }

    private static Map<String, Set<String>> byThing(List<Link> links) {
        return links.stream().collect(groupingBy(Link::of, mapping(Link::by, toSet())));
    }
}
