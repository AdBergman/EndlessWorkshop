package ewshop.gamefile;

import static java.util.function.Function.identity;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Ref;
import ewshop.domain.Technologies.EraStart;
import ewshop.domain.faction.CustomFaction.Instead;
import ewshop.domain.faction.CustomFaction.Lost;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Says what a player goes without when an affinity closes something, where its name does not say it. */
final class LossReader {
    /** The file numbers the relations between two empires. Two treaties with the same number lead to the same one, such as war. */
    private static final String TO_THE_SAME_RELATION = """
            SELECT closed.path AS closed, other.path AS other, terms.value ->> '$.words' AS words
            FROM records closed
            JOIN records other ON other.category = closed.category AND other.path <> closed.path
                AND other.json ->> '$.TargetDiplomaticState' = closed.json ->> '$.TargetDiplomaticState'
            JOIN derived_fields terms ON terms.path = other.path AND terms.field = 'treatyTerms'
            WHERE closed.category = 'DiplomaticStateChangeTreatyDefinition' AND words IS NOT NULL
            ORDER BY other.path
            """;

    private record Other(String closed, String other, String words) {}

    private final Map<Ref, Lost> ofEras;
    private final Map<Ref, List<Other>> others;
    private final Catalogue catalogue;

    LossReader(Export export, Catalogue catalogue, List<EraStart> eras) {
        this.catalogue = catalogue;
        ofEras = eras.stream().flatMap(start -> start.brings().stream().filter(brought -> !brought.effects().isEmpty())
                .map(brought -> new Lost(brought.thing(), Optional.of(start.era()), brought.effects(), List.of(), List.of())))
                .collect(toMap(Lost::thing, identity(), (earlier, _) -> earlier));
        others = export.sql(TO_THE_SAME_RELATION).query(Other.class).stream()
                .filter(one -> catalogue.at(one.closed).isPresent() && catalogue.listedAt(one.other).isPresent())
                .collect(groupingBy(one -> catalogue.page(one.closed)));
    }

    List<Lost> read(AffinityGates.Gates gates) {
        return gates.closes().stream().map(thing -> Optional.ofNullable(ofEras.get(thing))
                .orElseGet(() -> new Lost(thing, Optional.empty(), List.of(), gates.unless().getOrDefault(thing, List.of()),
                        instead(thing, gates.closes())))).toList();
    }

    private List<Instead> instead(Ref treaty, List<Ref> closed) {
        return others.getOrDefault(treaty, List.of()).stream().map(one -> new Instead(catalogue.page(one.other), one.words))
                .filter(one -> !closed.contains(one.treaty())).toList();
    }
}
