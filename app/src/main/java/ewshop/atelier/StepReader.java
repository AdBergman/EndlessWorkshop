package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.atelier.EffectReader.Given;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.faction.Step;
import java.util.List;
import java.util.Objects;
import java.util.TreeMap;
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

    private final Catalogue catalogue;
    private final EffectReader effects;
    private final BadRecords bad;
    private final List<Change> changes;

    StepReader(Export export, Catalogue catalogue, EffectReader effects) {
        this.catalogue = catalogue;
        this.effects = effects;
        bad = export.bad();
        changes = export.sql(TRAITS).query(Change.class).list();
        bad.reportIfNone("trait that changes a number of the empire", changes.stream());
    }

    List<Step> of(String path) {
        return of(path, null);
    }

    /** @param traits the paths of those of a faction, for what this faction has to reach. Null: it is not for one faction */
    List<Step> of(String path, @Nullable List<String> traits) {
        List<Given> gifts = effects.given(path);
        if (gifts.stream().anyMatch(gift -> gift.step() == null)) {
            throw new IllegalStateException("has a step without a number");
        }
        return gifts.stream().collect(groupingBy(Given::step, TreeMap::new, toList())).values().stream().map(step -> step(step, traits)).toList();
    }

    private Step step(List<Given> gifts, @Nullable List<String> traits) {
        Given first = gifts.getFirst();
        List<Ref> opens = gifts.stream().filter(this::isAThing).map(gift -> catalogue.page(gift.target())).distinct().toList();
        List<EffectLine> lines = gifts.stream().filter(gift -> !isAThing(gift)).flatMap(gift -> effects.linesOf(gift).stream()).toList();
        String at = traits == null ? first.threshold() : lowered(first, traits);
        return new Step(first.step(), at, opens, EffectLine.withoutRepeats(lines));
    }

    /** What this faction has to reach. Where the site does not understand the rule, the words of the game stay. */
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
