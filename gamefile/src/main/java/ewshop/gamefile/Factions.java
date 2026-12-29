package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Which faction a thing belongs to: the one with its affinity, or the only one that can have it. And who can have it at all. */
final class Factions {
    private static final String OWNERS = """
            SELECT own.path, faction.from_key AS faction
            FROM derived_links own
            JOIN edges faction ON faction.to_path = own.to_path AND faction.proof = 'proven'
                AND faction.from_category IN ('FactionDefinition', 'MinorFactionDefinition')
                AND faction.json_pointer LIKE '/FactionAffinityReference/%'
            WHERE own.field = 'factionAffinity' AND own.place = '$.affinity'
            UNION
            SELECT gate.path, max(CASE WHEN faction.value THEN faction.key END)
            FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate'
            GROUP BY gate.path HAVING sum(faction.value) = 1
            UNION
            SELECT from_path, to_key FROM edges
            WHERE from_category IN ('ElderCourtesanDefinition', 'QuestNotableDefinition') AND proof = 'proven' AND json_pointer LIKE '/Faction/%'
                AND to_category IN ('FactionDefinition', 'MinorFactionDefinition')
            """;

    private static final String OPEN_TO = """
            SELECT gate.path, faction.key AS faction FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate' AND faction.value
            """;

    private static final String CLOSED_TO = """
            SELECT gate.path, faction.key AS faction FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate' AND NOT faction.value
            """;

    /** What a faction begins with. Its affinity counts as a trait, and comes first. */
    private static final String TRAITS = """
            SELECT to_path AS path, from_key AS faction FROM edges
            WHERE from_category = 'FactionDefinition' AND proof = 'proven' AND to_path IS NOT NULL
              AND (json_pointer LIKE '/TraitReferences/%' OR json_pointer LIKE '/FactionAffinityReference/%')
            ORDER BY json_pointer LIKE '/TraitReferences/%', CAST(substr(json_pointer, length('/TraitReferences/') + 1) AS INTEGER)
            """;

    /** The gate says null for every faction when only a quest or something like it gives the thing. */
    private static final String GIVEN = """
            SELECT gate.path FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate'
            GROUP BY gate.path HAVING sum(faction.value) IS NULL
            """;

    /** What the game never shows to who has the trait. The affinity of the Last Lords hides Food, which they cannot produce or use. */
    private static final String HIDDEN = """
            SELECT gives.path, name.value ->> '$.name' AS number
            FROM derived_fields gives
            JOIN json_each(gives.value) list
            JOIN json_each(list.value, '$.effects') effect
            JOIN json_each(effect.value, '$.names') name
            WHERE gives.field = 'gives' AND effect.value ->> '$.effect' = 'SimulationEventEffect_HideProperties'
              AND name.value ->> '$.field' = 'HiddenPropertiesName'
            """;

    private static final String FORBIDDEN = """
            SELECT gives.path, name.value ->> '$.name' AS action
            FROM derived_fields gives
            JOIN json_each(gives.value) list
            JOIN json_each(list.value, '$.effects') effect
            JOIN json_each(effect.value, '$.names') name
            WHERE gives.field = 'gives' AND effect.value ->> '$.effect' = 'SimulationEventEffect_ProhibitAction'
              AND name.value ->> '$.field' = 'ActionType'
            """;

    private static final Map<Yield.Kind, String> YIELDS = Map.of(
            Yield.Kind.APPROVAL, "Approval", Yield.Kind.DUST, "Money", Yield.Kind.FOOD, "Food",
            Yield.Kind.INDUSTRY, "Industry", Yield.Kind.INFLUENCE, "Influence", Yield.Kind.SCIENCE, "Science");

    private record Owner(String path, String faction) {}

    private record Hidden(String path, String number) {}

    private record Forbidden(String path, String action) {}

    private final Map<String, List<String>> owners;
    private final Map<String, List<String>> openTo;
    private final Map<String, List<String>> closedTo;
    private final Map<String, List<String>> withTrait;
    private final Map<String, List<String>> traits;
    private final Map<String, Set<String>> hidden;
    private final List<Forbidden> forbidden;
    private final Set<String> given;
    private final Catalogue catalogue;
    private final List<String> major;

    Factions(Export export, Catalogue catalogue) {
        export.needs("factionAffinity", "factionGate");
        this.owners = factionsByPath(rows(export, OWNERS));
        this.openTo = factionsByPath(rows(export, OPEN_TO));
        this.closedTo = factionsByPath(rows(export, CLOSED_TO));
        List<Owner> begins = rows(export, TRAITS);
        this.withTrait = factionsByPath(begins);
        this.traits = begins.stream().collect(groupingBy(Owner::faction, mapping(Owner::path, toList())));
        if (withTrait.isEmpty()) {
            export.bad().report("The game data file does not say with which traits a faction begins.");
        }
        this.hidden = export.sql(HIDDEN).query(Hidden.class).stream().collect(groupingBy(Hidden::path, mapping(Hidden::number, toSet())));
        this.forbidden = export.sql(FORBIDDEN).query(Forbidden.class).list();
        export.bad().reportIfNone("action that a trait forbids", forbidden.stream());
        this.given = Set.copyOf(export.sql(GIVEN).query(String.class).list());
        this.catalogue = catalogue;
        this.major = catalogue.all().stream().map(Catalogue.Entry::ref).filter(ref -> ref.kind() == Kind.MAJOR_FACTION)
                .map(Ref::key).sorted().toList();
    }

    private static List<Owner> rows(Export export, String sql) {
        return export.sql(sql).query(Owner.class).list();
    }

    private static Map<String, List<String>> factionsByPath(List<Owner> rows) {
        return rows.stream().collect(groupingBy(Owner::path, mapping(Owner::faction, toList())));
    }

    /** The keys of the factions that a player can choose. */
    List<String> major() {
        return major;
    }

    /** The keys of the factions that begin with this trait. */
    List<String> withTrait(String path) {
        return withTrait.getOrDefault(path, List.of());
    }

    /** The game has actions that it does not let anyone do yet: every faction begins with a trait that forbids them. */
    boolean isForbiddenToAll(String action) {
        List<String> traits = forbidden.stream().filter(one -> one.action.equalsIgnoreCase(action)).map(Forbidden::path).toList();
        return major.stream().noneMatch(faction -> Collections.disjoint(traitsOf(faction), traits));
    }

    /** The paths of its affinity and then of its traits, in the order of the game. */
    List<String> traitsOf(String faction) {
        return traits.getOrDefault(faction, List.of());
    }

    /** The yields that are worth nothing to a faction, by its key: the game hides both what is produced of them and what comes in. */
    Map<String, List<Yield.Kind>> noUseFor() {
        return major.stream().collect(toMap(faction -> faction, this::noUseFor));
    }

    List<Yield.Kind> noUseFor(String faction) {
        Set<String> numbers = hidden.entrySet().stream().filter(trait -> withTrait(trait.getKey()).contains(faction))
                .flatMap(trait -> trait.getValue().stream()).collect(toSet());
        return YIELDS.keySet().stream().sorted()
                .filter(kind -> numbers.containsAll(List.of(YIELDS.get(kind) + "Produced", YIELDS.get(kind) + "Gain"))).toList();
    }

    Optional<Ref> ownerOf(String path) {
        List<String> factions = owners.getOrDefault(path, List.of());
        if (factions.size() > 1) {
            throw new IllegalStateException("belongs to more than one faction: " + factions);
        }
        return factions.stream().map(catalogue::withKey).findFirst();
    }

    /** The keys of the major factions that can have it by themselves. */
    List<String> openTo(String path) {
        return openTo.getOrDefault(path, List.of());
    }

    /** The keys of the major factions that can never have it, not even as a gift. */
    List<String> closedTo(String path) {
        return closedTo.getOrDefault(path, List.of());
    }

    /** It is open to nobody by itself. Its sources say who gets it. */
    boolean isGiven(String path) {
        return given.contains(path);
    }

    /** What is for all major factions is for everybody, and then the list is empty. So what is for nobody has no list at all. */
    List<Ref> onlyFor(List<String> factions) {
        if (factions.isEmpty()) {
            throw new IllegalStateException("does not say who can have it");
        }
        return factions.size() == major.size() ? List.of() : factions.stream().map(catalogue::withKey).toList();
    }
}
