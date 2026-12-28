package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.core.Ref;
import ewshop.core.codex.FileValue;
import ewshop.core.codex.FileValue.How;
import java.math.BigDecimal;
import java.util.ArrayDeque;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the numbers that the words for a player say in another way: 0.2 for 20%, and the rule behind a price or a reward. */
final class FileValueReader {
    /** An effect makes changes, and has one line for each of them in the same order. The file counts in thousandths. */
    private static final String CHANGES = """
            WITH rule AS MATERIALIZED (SELECT path, json FROM records WHERE json LIKE '%"PropertyEffects"%')
            SELECT rule.path AS effect, row_number() OVER (PARTITION BY rule.path ORDER BY part.key, change.key) - 1 AS place,
                change.value ->> '$.TargetProperty' AS property, change.value ->> '$.ToTargetOperation' AS operation,
                (SELECT group_concat(value, ' ') FROM json_each(change.value, '$.RpnOperationStack')) AS steps,
                (SELECT group_concat(value ->> '$.RawValue', ' ') FROM json_each(change.value, '$.ConstantStack')) AS thousandths,
                (SELECT group_concat(value, ' ') FROM json_each(change.value, '$.PropertyLocalName')) AS properties
            FROM rule, json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
            ORDER BY rule.path, place
            """;

    private static final String PRICE_CHANGES = """
            SELECT path, key, value ->> '$.operation' = 'multiply' AS multiplies, value ->> '$.value' AS number
            FROM derived_fields WHERE field = 'costModifier' AND value ->> '$.operation' IN ('add', 'multiply') AND value ->> '$.value' IS NOT NULL
            """;

    /** The amounts and the prices that a page shows. */
    private static final String RULES = """
            SELECT DISTINCT link.path, rule.key, rule.value FROM derived_links link
            JOIN derived_fields rule ON rule.path = link.to_path AND rule.field = 'ruleForm'
            WHERE link.field IN ('productionCost', 'technologyCost', 'instantCosts', 'gives', 'narrativeEvent', 'questFlow', 'factionAction',
                'minorFactionTerms', 'victoryCondition') AND rule.value ->> '$.state' = 'rule' AND json_array_length(rule.value, '$.inputs') > 0
            ORDER BY link.path, link.place
            """;

    /** The game's codes for what a change does with the number that is there. */
    private static final Map<Integer, How> CODES = Map.of(0, How.ADDS, 1, How.SUBTRACTS, 2, How.MULTIPLIES, 3, How.DIVIDES, 4, How.ADDS_A_SHARE,
            6, How.SETS, 7, How.AT_MOST);

    /** The game's codes for a sum. It writes both numbers first, and then what to do with them. */
    private static final Map<String, String> SUMS = Map.of("0", "(%s + %s)", "1", "(%s - %s)", "2", "(%s × %s)", "3", "(%s ÷ %s)",
            "5", "(%s ^ %s)", "6", "max(%s, %s)", "7", "min(%s, %s)");
    private static final String A_NUMBER = "10";
    private static final List<String> A_PROPERTY = List.of("8", "9");
    private static final Pattern NUMBERS = Pattern.compile("\\d+(?:[.,]\\d+)*");

    private record Change(String effect, int place, String property, @Nullable Integer operation, @Nullable String steps, @Nullable String thousandths,
                          @Nullable String properties) {}

    private record PriceChange(String path, String key, boolean multiplies, BigDecimal number) {}

    private record Rule(String path, String key, String value) {}

    private record Form(String text, List<Input> inputs) {}

    /** @param word stands in the text; empty where the text has the property itself */
    private record Input(String property, @Nullable String word) {}

    /** @param path of the effect, or of the thing with the price */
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
        Map<String, List<FileValue>> ofEffects = byPath(Stream.concat(changes(), priceChanges()));
        Map<String, List<FileValue>> rules = byPath(rules());
        return catalogue.all().stream().map(entry -> Map.entry(entry.ref(), Stream.concat(
                        Stream.concat(Stream.of(entry.path()), battle.partsOf(entry.path())).flatMap(effects::behind)
                                .flatMap(effect -> ofEffects.getOrDefault(effect, List.of()).stream()),
                        rules.getOrDefault(entry.path(), List.of()).stream()).distinct().toList()))
                .filter(entry -> !entry.getValue().isEmpty()).collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    private static Map<String, List<FileValue>> byPath(Stream<Of> all) {
        return all.collect(groupingBy(Of::path, mapping(Of::value, toList())));
    }

    private Stream<Of> changes() {
        List<Of> found = export.sql(CHANGES).query(Change.class).stream()
                .flatMap(change -> effects.wordsFor(change.effect, change.place).flatMap(words ->
                        export.bad().leaveOutIfBad(change.effect, "number of an effect", () -> value(change))
                                .filter(value -> change.steps != null || !isSaid(value.value(), words))).stream()
                        .map(value -> new Of(change.effect, value))).toList();
        export.bad().reportIfNone("number of an effect", found.stream());
        return found.stream();
    }

    private Stream<Of> priceChanges() {
        List<PriceChange> all = export.sql(PRICE_CHANGES).query(PriceChange.class).list();
        export.bad().reportIfNone("number that changes a price", all.stream());
        return all.stream().map(one -> new Of(one.path, new FileValue(one.key, one.multiplies ? How.MULTIPLIES : How.ADDS, written(one.number))))
                .filter(one -> effects.wordsFor(one.path, 0).filter(words -> !isSaid(one.value.value(), words)).isPresent());
    }

    private Stream<Of> rules() {
        List<Of> found = export.sql(RULES).query(Rule.class).stream().flatMap(rule -> export.bad()
                .leaveOutIfBad(rule.path, "rule of an amount", () -> new Of(rule.path, new FileValue(rule.key, How.SETS, inTheWordsOfTheFile(rule.value))))
                .stream()).toList();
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
        var numbers = new ArrayDeque<>(parts(change.thousandths).map(one -> written(new BigDecimal(one).movePointLeft(3))).toList());
        return new FileValue(change.property, how, change.steps == null ? numbers.remove()
                : sum(parts(change.steps).toList(), numbers, new ArrayDeque<>(parts(change.properties).toList())));
    }

    private static String sum(List<String> steps, ArrayDeque<String> numbers, ArrayDeque<String> properties) {
        var open = new ArrayDeque<String>();
        for (String step : steps) {
            if (step.equals(A_NUMBER)) {
                open.push(numbers.remove());
            } else if (A_PROPERTY.contains(step)) {
                open.push(properties.remove());
            } else {
                String second = open.pop();
                open.push(Json.word(SUMS, step).formatted(open.pop(), second));
            }
        }
        String all = open.pop();
        return all.startsWith("(") && all.endsWith(")") ? all.substring(1, all.length() - 1) : all;
    }

    private static boolean isSaid(String number, String words) {
        String amount = number.replace("-", "");
        return NUMBERS.matcher(words).results().anyMatch(said -> said.group().replace(",", "").equals(amount));
    }

    private static Stream<String> parts(@Nullable String all) {
        return Stream.ofNullable(all).flatMap(list -> Stream.of(list.split(" ")));
    }

    private static String written(BigDecimal number) {
        return number.signum() == 0 ? "0" : number.stripTrailingZeros().toPlainString();
    }
}
