package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Ref;
import ewshop.core.Technologies.EraEffect;
import ewshop.core.Technologies.EraStart;
import ewshop.core.Things;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads when an Era begins, and what begins with it. */
final class EraReader {
    private static final String STARTS = """
            SELECT era.value ->> '$.index' AS era, threshold.value ->> '$.technologies' AS technologies
            FROM derived_fields era JOIN derived_fields threshold ON threshold.path = era.path AND threshold.field = 'eraThreshold'
            WHERE era.field = 'eraIndex' AND technologies IS NOT NULL
            ORDER BY era
            """;

    private static final String UNLOCKED = """
            SELECT link.path AS effect, link.to_path AS thing
            FROM derived_fields gives
            JOIN json_each(gives.value) list
            JOIN json_each(list.value, '$.effects') effect
            JOIN derived_links link ON link.path = gives.path AND link.field = 'gives'
                AND link.place LIKE '$[' || list.key || '].effects[' || effect.key || '].records[%'
            WHERE gives.field = 'gives' AND effect.value ->> '$.effect' = 'SimulationEventEffect_UnlockConstructible'
            """;

    private record Start(int era, int technologies) {}

    private record Unlocked(String effect, String thing) {}

    /**
     * @param used    an Era brings it; most of them are leftovers
     * @param effects the kinds of what it does. Without any, the game says nothing about it either
     */
    private record Definition(boolean used, @Nullable Integer era, List<String> effects, List<Condition> factionTraits) {}

    /** @param operator any: only for who has the trait. none: only for who does not */
    private record Condition(String operator) {}

    private record Found(int era, List<EraEffect> effects) {}

    private final Catalogue catalogue;
    private final Factions factions;
    private final BadRecords bad;
    private final List<Start> starts;
    private final Map<String, Definition> definitions;
    private final Map<String, Map<String, String>> traits;
    private final Map<String, List<String>> unlocked;

    EraReader(Export export, Catalogue catalogue, Factions factions) {
        export.needs("eraIndex", "eraThreshold");
        this.catalogue = catalogue;
        this.factions = factions;
        bad = export.bad();
        starts = export.sql(STARTS).query(Start.class).list();
        definitions = export.field("eraEffect", Definition.class);
        traits = export.links("eraEffect");
        unlocked = export.sql(UNLOCKED).query(Unlocked.class).stream()
                .collect(groupingBy(Unlocked::effect, mapping(Unlocked::thing, toList())));
    }

    List<EraStart> read(Things things) {
        List<Found> found = definitions.entrySet().stream().filter(one -> one.getValue().used)
                .flatMap(one -> bad.leaveOutIfBad(one.getKey(), "Era effect", () -> found(one.getKey(), one.getValue(), things)).stream()).toList();
        found.stream().filter(one -> !one.effects.isEmpty() && starts.stream().noneMatch(start -> start.era == one.era))
                .forEach(one -> bad.report("Something begins with Era " + one.era + ", which has no start in the game data file, so no page shows it."));
        return starts.stream().map(start -> new EraStart(start.era, start.technologies, found.stream().filter(one -> one.era == start.era)
                .flatMap(one -> one.effects.stream()).sorted(Comparator.comparing(EraEffect::thing, Ref.BY_NAME)).toList())).toList();
    }

    private Found found(String path, Definition definition, Things things) {
        List<String> getIt = whoGetsIt(path, definition.factionTraits);
        if (getIt.isEmpty() || definition.effects.isEmpty()) {
            return new Found(definition.era, List.of()); // only for factions that players make, or nothing that the game tells
        }
        List<Ref> onlyFor = factions.onlyFor(getIt);
        Stream<EraEffect> built = unlocked.getOrDefault(path, List.of()).stream().map(thing -> new EraEffect(page(thing), onlyFor, List.of()));
        Stream<EraEffect> itself = catalogue.at(path).flatMap(ref -> things.find(ref.key())).stream()
                .filter(effect -> !effect.effects().isEmpty()).map(effect -> new EraEffect(effect.ref(), onlyFor, effect.effects()));
        List<EraEffect> all = Stream.concat(built, itself).toList();
        if (all.isEmpty()) {
            throw new IllegalStateException("does something that the site has no words for: " + definition.effects);
        }
        return new Found(definition.era, all);
    }

    /** @return the keys of the factions that meet every condition */
    private List<String> whoGetsIt(String path, List<Condition> conditions) {
        var getIt = new ArrayList<>(factions.major());
        for (int index = 0; index < conditions.size(); index++) {
            String trait = traits.getOrDefault(path, Map.of()).get("$.factionTraits[" + index + "].trait");
            if (trait == null) {
                throw new IllegalStateException("asks for a trait that is not in the file");
            }
            switch (conditions.get(index).operator) {
                case "any" -> getIt.retainAll(factions.withTrait(trait));
                case "none" -> getIt.removeAll(factions.withTrait(trait));
                default -> throw new IllegalStateException("has a condition that the site does not know: " + conditions.get(index).operator);
            }
        }
        return getIt;
    }

    private Ref page(String path) {
        return catalogue.at(path).orElseThrow(() -> new IllegalStateException("names something without a page: " + path));
    }
}
