package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Kind;
import ewshop.core.Ref;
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
            """;

    private static final String OPEN_TO = """
            SELECT gate.path, faction.key AS faction FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate' AND faction.value
            """;

    /** What a faction begins with. Its affinity counts as a trait. */
    private static final String TRAITS = """
            SELECT to_path AS path, from_key AS faction FROM edges
            WHERE from_category = 'FactionDefinition' AND proof = 'proven' AND to_path IS NOT NULL
              AND (json_pointer LIKE '/TraitReferences/%' OR json_pointer LIKE '/FactionAffinityReference/%')
            """;

    /** The gate says null for every faction when only a quest or something like it gives the thing. */
    private static final String GIVEN = """
            SELECT gate.path FROM derived_fields gate, json_each(gate.value, '$.factions') faction
            WHERE gate.field = 'factionGate'
            GROUP BY gate.path HAVING sum(faction.value) IS NULL
            """;

    private record Owner(String path, String faction) {}

    private final Map<String, List<String>> owners;
    private final Map<String, List<String>> openTo;
    private final Map<String, List<String>> withTrait;
    private final Set<String> given;
    private final Catalogue catalogue;
    private final List<String> major;

    Factions(Export export, Catalogue catalogue) {
        export.needs("factionAffinity", "factionGate");
        this.owners = factionsByPath(export, OWNERS);
        this.openTo = factionsByPath(export, OPEN_TO);
        this.withTrait = factionsByPath(export, TRAITS);
        if (withTrait.isEmpty()) {
            export.bad().report("The game data file does not say with which traits a faction begins.");
        }
        this.given = Set.copyOf(export.sql(GIVEN).query(String.class).list());
        this.catalogue = catalogue;
        this.major = catalogue.all().stream().map(Catalogue.Entry::ref).filter(ref -> ref.kind() == Kind.MAJOR_FACTION)
                .map(Ref::key).sorted().toList();
    }

    private static Map<String, List<String>> factionsByPath(Export export, String sql) {
        return export.sql(sql).query(Owner.class).stream().collect(groupingBy(Owner::path, mapping(Owner::faction, toList())));
    }

    /** The keys of the factions that a player can choose. */
    List<String> major() {
        return major;
    }

    /** The keys of the factions that begin with this trait. */
    List<String> withTrait(String path) {
        return withTrait.getOrDefault(path, List.of());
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
