package ewshop.atelier;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * Numbers that stand only in the game's own records of its rules, which count in thousandths. Each comes with everything that the record says
 * about it: a rule that has got another form is not known.
 */
final class RuleNumbers {
    private static final String CHANGES = """
            SELECT effect.value ->> '$.TargetProperty' AS property, effect.value ->> '$.ToTargetOperation' AS operation,
                effect.value ->> '$.RpnOperationStack' AS steps,
                (SELECT group_concat(value ->> '$.RawValue') FROM json_each(effect.value, '$.ConstantStack')) AS thousandths,
                (SELECT group_concat(value) FROM json_each(part.value, '$.Path.PropertyToFollow')) AS receivers,
                (SELECT group_concat(iif(value ->> '$.Inverted', 'not ', '') || (value ->> '$.serializableElementName'))
                    FROM json_each(part.value, '$.Path.Validations')) AS only_if
            FROM records rule, json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') effect
            WHERE rule.path = :path
            """;

    /** What a change does with the number that is there, and the game's code for it. */
    enum Operation {
        ADDS(0), TAKES_AWAY(1), MULTIPLIES(2), ADDS_A_SHARE(4), AT_MOST(7);

        private final int code;

        Operation(int code) {
            this.code = code;
        }
    }

    /**
     * @param steps     how the amount is worked out; "[]" for a fixed one
     * @param receivers whose number changes; null for the one that has the effect
     */
    record Change(String property, int operation, String steps, @Nullable String thousandths, @Nullable String receivers, @Nullable String onlyIf) {
        boolean is(Operation operation) {
            return this.operation == operation.code;
        }

        List<BigDecimal> numbers() {
            return Stream.ofNullable(thousandths).flatMap(all -> Stream.of(all.split(","))).map(one -> new BigDecimal(one).movePointLeft(3)).toList();
        }

        /** Whatever is there, nothing is left of it. */
        boolean leavesNothing() {
            return isFixed() && onlyIf == null && (is(Operation.MULTIPLIES) || is(Operation.AT_MOST)) && numbers().getFirst().signum() == 0;
        }

        private boolean isFixed() {
            return steps.equals("[]") && numbers().size() == 1 && receivers == null;
        }
    }

    private final Export export;

    RuleNumbers(Export export) {
        this.export = export;
    }

    List<Change> changes(String path) {
        return export.sql(CHANGES).param("path", path).query(Change.class).list();
    }

    /** The one fixed amount that a record always adds; below 0 when it takes something away. */
    Optional<BigDecimal> added(String path, String property) {
        return added(path, property, null);
    }

    Optional<BigDecimal> added(String path, String property, @Nullable String onlyIf) {
        return one(path, property, change -> change.isFixed() && (change.is(Operation.ADDS) || change.is(Operation.TAKES_AWAY))
                && Objects.equals(change.onlyIf, onlyIf))
                .map(change -> change.is(Operation.ADDS) ? change.numbers().getFirst() : change.numbers().getFirst().negate());
    }

    /** The same for a share of the number that is there: 0.15 is 15% more. */
    Optional<BigDecimal> share(String path, String property) {
        return one(path, property, change -> change.isFixed() && change.is(Operation.ADDS_A_SHARE) && change.onlyIf == null)
                .map(change -> change.numbers().getFirst());
    }

    /** The numbers of a rule that the site knows how to work out. */
    Optional<List<BigDecimal>> ofRule(String path, String property, Operation operation, String steps) {
        return one(path, property, change -> change.is(operation) && change.steps.equals(steps) && change.onlyIf == null).map(Change::numbers);
    }

    private Optional<Change> one(String path, String property, Predicate<Change> wanted) {
        List<Change> found = changes(path).stream().filter(change -> change.property.equals(property)).filter(wanted).toList();
        export.bad().reportIfNone("fixed rule about " + property + " in " + path, found.stream().filter(_ -> found.size() == 1));
        return found.size() == 1 ? Optional.of(found.getFirst()) : Optional.empty();
    }
}
