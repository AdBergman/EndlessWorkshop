package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.FileValue;
import ewshop.domain.codex.FileValue.How;
import java.math.BigDecimal;
import java.util.ArrayDeque;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Predicate;
import java.util.function.Supplier;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what a thing changes, with the names and the numbers of the file: 0.2 for 20%, and the rule behind a price or a reward. */
final class FileValueReader {
    /** An effect makes changes, and has one line for each of them in the same order. The file counts in thousandths. */
    private static final String CHANGES = """
            SELECT rule.path AS effect, row_number() OVER (PARTITION BY rule.path ORDER BY part.key, change.key) - 1 AS place,
                change.value ->> '$.TargetProperty' AS property, change.value ->> '$.ToTargetOperation' AS operation,
                (SELECT group_concat(value, ' ') FROM json_each(change.value, '$.RpnOperationStack')) AS steps,
                (SELECT group_concat(value ->> '$.RawValue', ' ') FROM json_each(change.value, '$.ConstantStack')) AS thousandths,
                (SELECT group_concat(value, ' ') FROM json_each(change.value, '$.PropertyLocalName')) AS properties
            FROM records rule, json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
            WHERE rule.asset_type LIKE '%.Descriptor,%'
            ORDER BY rule.path, place
            """;

    private static final String PRICE_CHANGES = """
            SELECT path, key, value ->> '$.operation' = 'multiply' AS multiplies, value ->> '$.value' AS number
            FROM derived_fields WHERE field = 'costModifier' AND value ->> '$.operation' IN ('add', 'multiply') AND value ->> '$.value' IS NOT NULL
            """;

    /** The amounts and the prices that a page shows. */
    private static final String RULES = """
            SELECT DISTINCT link.path, rule.path AS rule, rule.key, rule.value FROM derived_links link
            JOIN derived_fields rule ON rule.path = link.to_path AND rule.field = 'ruleForm'
            WHERE link.field IN ('productionCost', 'technologyCost', 'instantCosts', 'gives', 'narrativeEvent', 'questFlow', 'factionAction',
                'minorFactionTerms', 'victoryCondition') AND rule.value ->> '$.state' = 'rule' AND json_array_length(rule.value, '$.inputs') > 0
            ORDER BY link.path, link.place
            """;

    /** The game's codes for what a change does with the number that is there. */
    private static final Map<Integer, How> CODES = Map.of(0, How.ADDS, 1, How.SUBTRACTS, 2, How.MULTIPLIES, 3, How.DIVIDES, 4, How.ADDS_A_SHARE,
            6, How.AT_LEAST, 7, How.AT_MOST);

    /** The game's codes for a sum. It writes both numbers first, and then what to do with them. */
    private static final Map<String, String> SUMS = Map.of("0", "(%s + %s)", "1", "(%s - %s)", "2", "(%s × %s)", "3", "(%s ÷ %s)",
            "5", "(%s ^ %s)", "6", "max(%s, %s)", "7", "min(%s, %s)");
    private static final String PLUS = "0";
    private static final String A_NUMBER = "10";
    private static final List<String> A_PROPERTY = List.of("8", "9");
    private static final Pattern NUMBERS = Pattern.compile("\\d+(?:[.,]\\d+)*%?");

    private record Change(String effect, int place, @Nullable String property, @Nullable Integer operation, @Nullable String steps,
                          @Nullable String thousandths, @Nullable String properties) {}

    private record PriceChange(String path, String key, boolean multiplies, String number) {}

    /** @param path of the thing that shows the amount */
    private record Rule(String path, String rule, String key, String value) {}

    private record Form(String text, List<Input> inputs) {}

    /** @param word stands in the text; empty where the text has the property itself */
    private record Input(String property, @Nullable String word) {}

    /**
     * @param line    the words for it; empty when it has no line that the site shows
     * @param numbers all that it counts with
     * @param value   read only when a page has it: the site does not need to know what the others do
     */
    private record Raw(String effect, Optional<String> line, List<BigDecimal> numbers, boolean isSum, Supplier<FileValue> value) {
        /** "+20%" does not say 0.2, and no line says how a sum is worked out. */
        boolean isSaidInAnotherWay() {
            return line.filter(words -> isSum || numbers.stream().noneMatch(number -> isSaid(written(number), words))).isPresent();
        }
    }

    /** @param path of the thing with the price */
    private record Of(String path, FileValue value) {}

    private final Export export;
    private final Catalogue catalogue;
    private final EffectReader effects;
    private final BattleStatusReader battle;

    FileValueReader(Export export, Catalogue catalogue, EffectReader effects, BattleStatusReader battle) {
        this.export = export;
        this.catalogue = catalogue;
        this.effects = effects;
        this.battle = battle;
    }

    Map<Ref, List<FileValue>> read() {
        Map<String, List<Raw>> raw = Stream.concat(changes(), priceChanges()).collect(groupingBy(Raw::effect));
        Map<String, List<FileValue>> rules = rules().collect(groupingBy(Of::path, mapping(Of::value, toList())));
        return catalogue.all().stream().map(entry -> Map.entry(entry.ref(), Stream.concat(
                        // A unit has its numbers in its row already, by the names that the game shows.
                        Stream.concat(valuesOf(effectsOf(entry), raw, one -> entry.ref().kind() != Kind.UNIT || one.isSaidInAnotherWay()),
                                besideOthers(entry, raw)),
                        rules.getOrDefault(entry.path(), List.of()).stream()).distinct().toList()))
                .filter(entry -> !entry.getValue().isEmpty()).collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    private Stream<FileValue> valuesOf(Stream<String> records, Map<String, List<Raw>> raw, Predicate<Raw> isWanted) {
        return records.flatMap(effect -> raw.getOrDefault(effect, List.of()).stream()).filter(isWanted).flatMap(one -> value(one).stream())
                .filter(FileValueReader::changesSomething);
    }

    /** What a building adds where it stands beside something. The record of that says beside what, so its name stands with the number. */
    private Stream<FileValue> besideOthers(Catalogue.Entry entry, Map<String, List<Raw>> raw) {
        return effects.applied(entry.path(), "OwnSynergyReferences", "SettlementWideSynergyReferences").stream()
                .flatMap(synergy -> valuesOf(effects.behind(synergy), raw, _ -> true).map(value -> value.withIn(Optional.of(keyOf(synergy)))));
    }

    private static String keyOf(String path) {
        return path.substring(path.lastIndexOf('/') + 1).replace(".json", "");
    }

    /** A hero skill does what the ability does that it gives. */
    private Stream<String> effectsOf(Catalogue.Entry entry) {
        Stream<String> abilities = entry.ref().kind() == Kind.HERO_SKILL ? effects.behind(entry.path()) : Stream.empty();
        return Stream.concat(Stream.of(entry.path()), abilities).flatMap(path -> Stream.concat(Stream.of(path), battle.partsOf(path)))
                .flatMap(effects::behind);
    }

    /** Some effects add 0, only to have a sentence beside them: "Unlocks Resource trade". */
    private static boolean changesSomething(FileValue one) {
        return !one.value().equals("0") || !Set.of(How.ADDS, How.SUBTRACTS, How.ADDS_A_SHARE).contains(one.how());
    }

    private Optional<FileValue> value(Raw one) {
        return export.bad().leaveOutIfBad(one.effect, "number of an effect", one.value);
    }

    private Stream<Raw> changes() {
        List<Change> all = export.sql(CHANGES).query(Change.class).list();
        export.bad().reportIfNone("number of an effect", all.stream());
        return all.stream()
                .flatMap(one -> export.bad().leaveOutIfBad(one.effect, "number of an effect", () -> raw(one)).stream());
    }

    private Raw raw(Change one) {
        return new Raw(one.effect, effects.wordsFor(one.effect, one.place), numbers(one).toList(), one.steps != null, () -> value(one));
    }

    private Stream<Raw> priceChanges() {
        List<PriceChange> all = export.sql(PRICE_CHANGES).query(PriceChange.class).list();
        export.bad().reportIfNone("number that changes a price", all.stream());
        return all.stream().flatMap(one -> export.bad().leaveOutIfBad(one.path, "number that changes a price", () -> raw(one)).stream());
    }

    private Raw raw(PriceChange one) {
        var number = new BigDecimal(one.number);
        return new Raw(one.path, effects.wordsFor(one.path, 0), List.of(number), false,
                () -> FileValue.of(one.key, one.multiplies ? How.MULTIPLIES : How.ADDS, written(number)));
    }

    private Stream<Of> rules() {
        List<Of> found = export.sql(RULES).query(Rule.class).stream().flatMap(one -> export.bad().leaveOutIfBad(one.rule, "rule of an amount",
                () -> new Of(one.path, FileValue.of(one.key, How.SETS, inTheWordsOfTheFile(one.value)))).stream()).toList();
        export.bad().reportIfNone("rule of an amount", found.stream());
        return found.stream();
    }

    /** The longest word first: one can stand in another. */
    private static String inTheWordsOfTheFile(String form) {
        Form rule = Json.read(form, Form.class);
        String text = rule.text;
        for (Input input : rule.inputs.stream().filter(input -> input.word != null).sorted(Comparator.comparing((Input input) -> -input.word.length())).toList()) {
            text = text.replace(input.word, input.property);
        }
        return text;
    }

    private static FileValue value(Change change) {
        How how = Optional.ofNullable(change.operation).map(CODES::get)
                .orElseThrow(() -> new IllegalStateException("does something that the site does not know: " + change.operation));
        var numbers = new ArrayDeque<>(numbers(change).map(FileValueReader::written).toList());
        return FileValue.of(change.property, how, change.steps == null ? numbers.remove()
                : sum(parts(change.steps).toList(), numbers, new ArrayDeque<>(parts(change.properties).toList())));
    }

    private static Stream<BigDecimal> numbers(Change change) {
        return parts(change.thousandths).map(one -> new BigDecimal(one).movePointLeft(3));
    }

    private static String sum(List<String> steps, ArrayDeque<String> numbers, ArrayDeque<String> properties) {
        var open = new ArrayDeque<String>();
        String lastSum = "";
        for (String step : steps) {
            if (step.equals(A_NUMBER)) {
                open.push(numbers.remove());
            } else if (A_PROPERTY.contains(step)) {
                open.push(properties.remove());
            } else {
                String second = open.pop();
                String first = open.pop();
                // "a + b + c" and not "(a + b) + c": one sum of the file has 32 parts.
                boolean isOneSum = step.equals(PLUS) && first.equals(lastSum);
                open.push(Json.word(SUMS, step).formatted(isOneSum ? withoutBrackets(first) : first, second));
                lastSum = step.equals(PLUS) ? open.peek() : lastSum;
            }
        }
        String all = open.pop();
        return all.startsWith("(") && all.endsWith(")") ? withoutBrackets(all) : all;
    }

    private static String withoutBrackets(String sum) {
        return sum.substring(1, sum.length() - 1);
    }

    private static boolean isSaid(String number, String words) {
        String amount = number.replace("-", "");
        return amounts(words).stream().anyMatch(said -> said.replace("%", "").equals(amount));
    }

    /** "1200" and "25%". */
    private static List<String> amounts(String words) {
        return NUMBERS.matcher(words).results().map(MatchResult::group).map(said -> said.replace(",", "")).toList();
    }

    private static Stream<String> parts(@Nullable String all) {
        return Stream.ofNullable(all).flatMap(list -> Stream.of(list.split(" ")));
    }

    private static String written(BigDecimal number) {
        return number.signum() == 0 ? "0" : number.stripTrailingZeros().toPlainString();
    }
}
