package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Building;
import ewshop.domain.Building.Army;
import ewshop.domain.Building.Limit;
import ewshop.domain.Building.Line;
import ewshop.domain.Cost.Purpose;
import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.How;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** Reads what an improvement and a District have in common. */
final class BuildingReader {
    private static final String ARMIES = """
            SELECT gives.path AS building, unit.to_path AS unit, effect.value ->> '$.amount.value' AS armies
            FROM derived_fields kind
            JOIN derived_fields gives ON gives.path = kind.path AND gives.field = 'gives'
            JOIN json_each(gives.value) list
            JOIN json_each(list.value, '$.effects') effect
            JOIN derived_links unit ON unit.path = gives.path AND unit.field = 'gives'
                AND unit.place LIKE '$[' || list.key || '].effects[' || effect.key || '].records[%'
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' IN ('district', 'improvement')
              AND effect.value ->> '$.armyOf' = 'player'
            ORDER BY unit.path, unit.place
            """;

    /**
     * What tells that a faction has its own in the place of another: an improvement then uses the other's name, and a District has all the
     * tags of the other, so that the game counts it as one of those.
     */
    private static final String MARKS = """
            SELECT name.path AS building, name.value ->> '$.title' AS mark
            FROM derived_fields kind JOIN derived_fields name ON name.path = kind.path AND name.field = 'displayText'
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'improvement' AND mark IS NOT NULL
            UNION ALL
            SELECT tag.from_path, tag.to_path
            FROM derived_fields kind JOIN edges tag ON tag.from_path = kind.path AND tag.proof = 'proven'
                AND tag.json_pointer LIKE '/OwnDescriptorReferences/%' AND tag.to_category = 'DistrictTagDescriptors'
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'district'
            """;

    private record ArmyRow(String building, String unit, String armies) {}

    private record Mark(String building, String mark) {}

    private record Uniqueness(String value) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final SourceReader sources;
    private final YieldReader yields;
    private final CostReader costs;
    private final DistrictIndex districts;
    private final Map<String, Uniqueness> limits;
    private final Map<String, List<ArmyRow>> armies;
    private final Map<String, Set<String>> marks;

    BuildingReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, YieldReader yields,
                   CostReader costs, DistrictIndex districts) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.sources = sources;
        this.yields = yields;
        this.costs = costs;
        this.districts = districts;
        limits = export.field("uniqueness", Uniqueness.class);
        armies = export.sql(ARMIES).query(ArmyRow.class).stream().collect(groupingBy(ArmyRow::building));
        marks = export.sql(MARKS).query(Mark.class).stream().collect(groupingBy(Mark::building, mapping(Mark::mark, toSet())));
    }

    /**
     * @param effects    what it does by itself
     * @param neighbours what its neighbours add
     */
    Building building(Catalogue.Entry entry, List<EffectLine> effects, List<EffectLine> neighbours) {
        String path = entry.path();
        SourceReader.Availability available = sources.of(path);
        List<Ref> onlyFor = sources.buildersOf(path);
        return Building.builder()
                .ref(entry.ref())
                .era(available.era())
                .eraByFaction(sources.erasByFaction(path))
                .onlyFor(onlyFor)
                .standsFor(onlyFor.size() == 1 ? standsFor(path, onlyFor.getFirst()) : Optional.empty())
                .limit(Optional.ofNullable(limits.get(path)).map(limit -> limit(limit.value)))
                .costs(costs.of(path, Purpose.BUILD, 0))
                .yields(Stream.concat(effects.stream(), neighbours.stream())
                        .flatMap(line -> yields.in(line, districts.namedIn(line)).stream()).toList())
                .saves(effects.stream().flatMap(BuildingReader::savedBy).distinct().toList())
                .effects(effects.stream().map(this::line).toList())
                .givesUnits(armies(path))
                .sources(available.ways())
                .lore(texts.read(entry.lore()))
                .build();
    }

    private Line line(EffectLine line) {
        return new Line(line.text(), line.under(), districts.namedIn(line), line.change(), Optional.empty(),
                UnknownForEachLevel.atHigherLevels(line));
    }

    private static Stream<Yield.Kind> savedBy(EffectLine line) {
        return line.change().filter(change -> change.how() == How.SAVES).stream().flatMap(change -> change.of().stream());
    }

    private Optional<Ref> standsFor(String path, Ref faction) {
        Set<String> own = marks.getOrDefault(path, Set.of());
        return marks.keySet().stream()
                .filter(other -> own.containsAll(marks.get(other)) && isCommonButClosedTo(faction, other))
                .flatMap(other -> catalogue.listedAt(other).stream()).min(Ref.BY_NAME);
    }

    private boolean isCommonButClosedTo(Ref faction, String path) {
        List<String> open = factions.openTo(path);
        return open.size() > 1 && !open.contains(faction.key());
    }

    private static Limit limit(String word) {
        return Arrays.stream(Limit.values()).filter(limit -> limit.toString().equals(word)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("The site does not know the limit " + word));
    }

    private List<Army> armies(String path) {
        Map<String, List<ArmyRow>> byUnit = armies.getOrDefault(path, List.of()).stream().collect(groupingBy(ArmyRow::unit));
        return byUnit.entrySet().stream()
                .map(unit -> new Army(catalogue.at(unit.getKey()).orElseThrow(), unit.getValue().stream().mapToInt(BuildingReader::armies).sum()))
                .sorted(comparing(Army::unit, Ref.BY_NAME)).toList();
    }

    /** A row for each unit of an army. */
    private static int armies(ArmyRow row) {
        return new BigDecimal(row.armies).intValueExact();
    }
}
