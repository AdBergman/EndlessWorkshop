package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.atelier.EffectReader.Given;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.faction.Step;
import ewshop.core.faction.Step.AtFor;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;

/** Reads the steps of a gauge and of a population. */
final class StepReader {
    /** What the traits of a faction do to the numbers of its empire. Without an amount it is more than adding one. */
    private static final String TRAITS = """
            SELECT trait.from_path AS trait, change.value ->> '$.TargetProperty' AS property,
                   CASE WHEN change.value ->> '$.ToTargetOperation' = 0 AND json_array_length(change.value, '$.RpnOperationStack') = 0
                             AND json_array_length(part.value, '$.Path.Validations') = 0
                             AND change.value ->> '$.ConstantStack[0].RawValue' % 1000 = 0
                        THEN change.value ->> '$.ConstantStack[0].RawValue' / 1000 END AS amount
            FROM edges trait
            JOIN records effect ON effect.path = trait.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change
            WHERE trait.proof = 'proven' AND trait.json_pointer LIKE '/serializationData/%' AND trait.from_path IN (
                SELECT to_path FROM edges WHERE from_category = 'FactionDefinition' AND proof = 'proven')
            """;

    private static final Pattern NUMBER = Pattern.compile("\\d+");
    /** "5 - PopulationCollectionThreshold1Reduction" */
    private static final Pattern LOWERED = Pattern.compile("(\\d+) - (\\w+)");

    private record Change(String trait, String property, @Nullable Integer amount) {}

    private record Threshold(String at, List<AtFor> exceptions) {}

    private final Catalogue catalogue;
    private final Factions factions;
    private final EffectReader effects;
    private final BadRecords bad;
    private final List<Change> changes;

    StepReader(Export export, Catalogue catalogue, Factions factions, EffectReader effects) {
        this.catalogue = catalogue;
        this.factions = factions;
        this.effects = effects;
        bad = export.bad();
        changes = export.sql(TRAITS).query(Change.class).list();
        bad.reportIfNone("trait that changes a number of the empire", changes.stream());
    }

    /** Of a gauge. No trait changes its numbers. */
    List<Step> of(String path) {
        return of(path, step -> new Threshold(step.threshold(), List.of()));
    }

    /** Of the people of one faction, with what this faction has to reach. */
    List<Step> of(String path, Ref faction) {
        return of(path, step -> new Threshold(lowered(step, factions.traitsOf(faction.key())), List.of()));
    }

    /** Of people that can live with many factions. */
    List<Step> forAll(String path) {
        return of(path, this::forAll);
    }

    private List<Step> of(String path, Function<Given, Threshold> threshold) {
        List<Given> gifts = effects.given(path);
        if (gifts.stream().anyMatch(gift -> gift.step() == null)) {
            throw new IllegalStateException("has a step without a number");
        }
        return gifts.stream().collect(groupingBy(Given::step, TreeMap::new, toList())).values().stream()
                .map(step -> step(step, threshold.apply(step.getFirst()))).toList();
    }

    private Step step(List<Given> gifts, Threshold threshold) {
        List<Ref> opens = gifts.stream().filter(this::isAThing).map(gift -> catalogue.page(gift.target())).distinct().toList();
        List<EffectLine> lines = gifts.stream().filter(gift -> !isAThing(gift)).flatMap(gift -> effects.linesOf(gift).stream()).toList();
        return new Step(gifts.getFirst().step(), threshold.at, threshold.exceptions, opens, EffectLine.withoutRepeats(lines));
    }

    private Threshold forAll(Given step) {
        String usual = lowered(step, List.of());
        Map<String, List<Ref>> byNumber = factions.major().stream()
                .collect(groupingBy(faction -> lowered(step, factions.traitsOf(faction)), TreeMap::new, mapping(catalogue::withKey, toList())));
        byNumber.remove(usual);
        return new Threshold(usual, byNumber.entrySet().stream().map(other -> new AtFor(other.getKey(), other.getValue())).toList());
    }

    /** What a faction with these traits has to reach. Where the site does not understand the rule, the words of the game stay. */
    private String lowered(Given step, List<String> traits) {
        if (step.threshold() == null || NUMBER.matcher(step.threshold()).matches()) {
            return step.threshold();
        }
        Matcher rule = LOWERED.matcher(Objects.requireNonNullElse(step.rule(), ""));
        List<Change> lowering = !rule.matches() ? List.of()
                : changes.stream().filter(change -> change.property.equals(rule.group(2)) && traits.contains(change.trait)).toList();
        if (!rule.matches() || lowering.stream().anyMatch(change -> change.amount == null)) {
            bad.report("The site does not understand how many of a people a step needs: " + step.threshold());
            return step.threshold();
        }
        return String.valueOf(Integer.parseInt(rule.group(1)) - lowering.stream().mapToInt(Change::amount).sum());
    }

    /** It has a page that says what it does. The rest are nameless effects, whose lines stand here. */
    private boolean isAThing(Given gift) {
        return gift.text() == null && catalogue.at(gift.target()).isPresent();
    }
}
