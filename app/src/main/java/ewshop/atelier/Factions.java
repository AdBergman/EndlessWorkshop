package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Kind;
import ewshop.core.Ref;
import java.util.List;
import java.util.Map;
import java.util.Optional;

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

    private record Owner(String path, String faction) {}

    private final Map<String, List<String>> owners;
    private final Map<String, List<String>> openTo;
    private final Catalogue catalogue;
    private final long majorFactions;

    Factions(Export export, Catalogue catalogue) {
        export.needs("factionAffinity", "factionGate");
        this.owners = factionsByPath(export, OWNERS);
        this.openTo = factionsByPath(export, OPEN_TO);
        this.catalogue = catalogue;
        this.majorFactions = catalogue.all().stream().filter(entry -> entry.ref().kind() == Kind.MAJOR_FACTION).count();
    }

    private static Map<String, List<String>> factionsByPath(Export export, String sql) {
        return export.sql(sql).query(Owner.class).stream().collect(groupingBy(Owner::path, mapping(Owner::faction, toList())));
    }

    Optional<Ref> ownerOf(String path) {
        List<String> factions = owners.getOrDefault(path, List.of());
        if (factions.size() > 1) {
            throw new IllegalStateException("belongs to more than one faction: " + factions);
        }
        return factions.stream().map(catalogue::withKey).findFirst();
    }

    /** The keys of the major factions that can have it. None also stands for "not known": then its sources say who gets it. */
    List<String> openTo(String path) {
        return openTo.getOrDefault(path, List.of());
    }

    /** What is for all major factions is for everybody, and then the list is empty. */
    List<Ref> onlyFor(List<String> factions) {
        return factions.size() == majorFactions ? List.of() : factions.stream().map(catalogue::withKey).toList();
    }
}
