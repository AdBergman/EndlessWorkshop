package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Building;
import ewshop.domain.Building.Line;
import ewshop.domain.District;
import ewshop.domain.District.TraitChanges;
import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.domain.Things;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** Adds to a District what the traits change about it that a faction begins with. */
final class DistrictTraits {
    /**
     * What the effects of the traits change about Districts, and which tag a District needs for it. The lines of an effect stand in the order
     * of its changes. A change that asks for more than one tag is about a City Hall or a Ministry, which have no page.
     */
    private static final String CHANGES = """
            WITH applied AS MATERIALIZED (
                SELECT from_path AS trait, to_path AS effect FROM edges
                WHERE from_category LIKE 'FactionTrait%' AND proof = 'proven' AND json_pointer LIKE '/serializationData/%'),
            change AS MATERIALIZED (
                SELECT effect.path AS effect, part.key AS part, part.value AS rule, change.value AS change,
                       row_number() OVER (PARTITION BY effect.path ORDER BY part.key, change.key) - 1 AS place
                FROM records effect, json_each(effect.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
                WHERE effect.path IN (SELECT effect FROM applied))
            SELECT applied.trait, change.effect, change.place, tag.to_path AS tag, change.change ->> '$.TargetProperty' AS number,
                   change.change ->> '$.ToTargetOperation' = 1 AS is_less
            FROM applied JOIN change ON change.effect = applied.effect
            JOIN edges tag ON tag.from_path = change.effect AND tag.proof = 'proven'
                AND tag.json_pointer LIKE '/Effects/' || change.part || '/Path/Validations/%'
            WHERE change.rule ->> '$.Path.PropertyToFollow[#-1]' = 'Districts'
                AND json_array_length(change.rule, '$.Path.Validations') = 1 AND NOT change.rule ->> '$.Path.Validations[0].Inverted'
            ORDER BY change.effect, change.place
            """;

    /** The numbers that the lines of a District count with. */
    private static final String FACTORS = """
            SELECT own.from_path AS district, effect.path AS effect, number.value AS number,
                   (SELECT count(*) FROM json_each(effect.json, '$.Effects') before, json_each(before.value, '$.PropertyEffects') one
                    WHERE before.key < part.key OR before.key = part.key AND one.key < change.key) AS place
            FROM edges own JOIN records effect ON effect.path = own.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change, json_each(change.value, '$.PropertyLocalName') number
            WHERE own.from_category IN (SELECT category FROM derived_fields WHERE field = 'recordKind' AND value ->> '$.kind' = 'district')
                AND own.json_pointer LIKE '/OwnDescriptorReferences/%' AND own.proof = 'proven'
            """;

    /**
     * @param place  of its line among those of the effect
     * @param number what it changes
     */
    private record Change(String trait, String effect, int place, String tag, String number, boolean isLess) {}

    private record Factor(String district, String effect, int place, String number) {}

    /** @param free the lines that stand under no heading, such as "Adds an effect to Keep:" */
    private record Said(List<EffectLine> all, List<EffectLine> free) {
        /** "Housing districts don't grant population slots." */
        List<EffectLine> inTheTooltip() {
            return free.stream().filter(line -> !line.notInTooltip()).toList();
        }
    }

    private final Factions factions;
    private final Catalogue catalogue;
    private final EffectReader effects;
    private final DistrictIndex index;
    private final Map<String, List<Change>> changes;
    private final Map<String, List<Factor>> factors;
    /** What the pages say of each trait, by its path. */
    private final Map<String, Said> said;

    DistrictTraits(Export export, Factions factions, Catalogue catalogue, EffectReader effects, TraitReader traits, DistrictIndex index,
                   Things things) {
        this.factions = factions;
        this.catalogue = catalogue;
        this.effects = effects;
        this.index = index;
        List<Change> all = export.sql(CHANGES).query(Change.class).list();
        export.bad().reportIfNone("trait that changes something about Districts", all.stream());
        changes = all.stream().collect(groupingBy(Change::trait));
        factors = export.sql(FACTORS).query(Factor.class).stream().collect(groupingBy(Factor::district));
        // The first of all is the affinity. What it does to Districts it does to the Tiles under them.
        said = factions.major().stream().flatMap(faction -> factions.traitsOf(faction).stream().skip(1)).distinct()
                .filter(trait -> traits.isShown(trait) || changes.containsKey(trait))
                .flatMap(trait -> export.bad().leaveOutIfBad(trait, "trait of a faction",
                        () -> Map.entry(trait, said(traits.read(trait, things).effects()))).stream())
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private static Said said(List<EffectLine> lines) {
        return new Said(lines, lines.stream().filter(line -> !line.under() && !line.endsWithColon()).toList());
    }

    /** @param path of the District */
    District addTo(String path, District district) {
        Building building = district.building();
        List<Ref> who = building.onlyFor().isEmpty() ? factions.major().stream().map(catalogue::withKey).toList() : building.onlyFor();
        List<Line> lines = building.effects().stream().map(line -> line.withNotFor(notFor(line, path, who))).toList();
        return district.withBuilding(building.toBuilder().effects(lines).build())
                .withTraits(who.stream().map(faction -> changesFor(faction, path, district))
                        .filter(changes -> !changes.lines().isEmpty() || !changes.general().isEmpty())
                        .sorted(comparing((TraitChanges changes) -> changes.lines().isEmpty()).thenComparing(TraitChanges::faction, Ref.BY_NAME))
                        .toList());
    }

    private Optional<List<Ref>> notFor(Line line, String path, List<Ref> factions) {
        return Optional.of(factions.stream().filter(faction -> traitsOf(faction).anyMatch(trait -> takesAway(trait, path, line))).toList())
                .filter(not(List::isEmpty));
    }

    private Stream<String> traitsOf(Ref faction) {
        return factions.traitsOf(faction.key()).stream().filter(said::containsKey);
    }

    private TraitChanges changesFor(Ref faction, String path, District district) {
        var own = new ArrayList<EffectLine>();
        var general = new ArrayList<EffectLine>();
        traitsOf(faction).forEach(trait -> {
            if (district.building().effects().stream().anyMatch(line -> takesAway(trait, path, line))) {
                own.addAll(said.get(trait).inTheTooltip());
            }
            List<EffectLine> underItsName = underItsName(trait, district.building().ref());
            own.addAll(underItsName);
            for (Change change : changes.getOrDefault(trait, List.of())) {
                if (isItsOwn(change.tag, path)) {
                    linesOf(change).filter(line -> !LineComparison.isSaid(line, underItsName)).map(line -> asTheTraitSaysIt(trait, line)).forEach(own::add);
                } else if (index.levelsWith(change.tag, path).anyMatch(level -> level == 1 || reaches(faction, level, district))) {
                    linesOf(change).map(line -> asTheTraitSaysIt(trait, line)).forEach(general::add);
                }
            }
        });
        return new TraitChanges(faction, own.stream().distinct().toList(), general.stream().distinct().toList());
    }

    private boolean isItsOwn(String tag, String path) {
        return index.withTag(tag).stream().anyMatch(entry -> entry.path().equals(path));
    }

    private static boolean reaches(Ref faction, int level, District district) {
        return district.levels().stream().filter(one -> one.number() == level).flatMap(one -> one.needs().stream())
                .anyMatch(need -> need.onlyFor().isEmpty() || need.onlyFor().contains(faction));
    }

    private Stream<EffectLine> linesOf(Change change) {
        return effects.linesOf(change.effect, place -> place == change.place).stream();
    }

    /** The trait has the better words mostly. Only what it does not say is said by the effect. */
    private EffectLine asTheTraitSaysIt(String trait, EffectLine line) {
        return said.get(trait).free.stream().filter(own -> LineComparison.isSaid(line, List.of(own))).findFirst().orElse(line);
    }

    /** What stands under "Adds an effect to Keep:". */
    private List<EffectLine> underItsName(String trait, Ref district) {
        var lines = new ArrayList<EffectLine>();
        boolean isAboutIt = false;
        for (EffectLine line : said.get(trait).all) {
            if (line.endsWithColon()) {
                isAboutIt = index.namedIn(line).contains(district);
            } else if (isAboutIt && line.under()) {
                lines.add(line.notUnder());
            }
        }
        return lines;
    }

    /**
     * The trait lessens a number that the line of the District counts with, and says in a sentence that the District gives nothing of it. The
     * file does not say with how much that number starts, so without the sentence nobody would know that nothing is left.
     */
    private boolean takesAway(String trait, String path, Line line) {
        return !said.get(trait).inTheTooltip().isEmpty() && changes.getOrDefault(trait, List.of()).stream()
                .filter(change -> change.isLess && isItsOwn(change.tag, path)).map(Change::number)
                .anyMatch(number -> factors.getOrDefault(path, List.of()).stream().filter(factor -> factor.number.equals(number))
                        .flatMap(factor -> effects.linesOf(factor.effect, place -> place == factor.place).stream())
                        .anyMatch(counted -> counted.text().equals(line.text())));
    }
}
