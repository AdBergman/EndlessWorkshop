package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Cost.Growth;
import ewshop.core.Cost.Growth.Part;
import ewshop.core.Ref;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;

/** Reads how a price grows with the Districts of the City. A rule is understood completely, or it has no parts at all. */
final class GrowthReader {
    /** The number of Districts that were built in the City, as the game calls it. */
    private static final String BUILT = "DistrictCountAnyDistricts";

    /**
     * Which District raises which number of its City. The settlement has an effect for each number, which finds the Districts by a tag or by
     * an effect of theirs; one District raises its number by an effect of its own.
     */
    private static final String COUNTS = """
            WITH raised AS (
                SELECT number.to_key AS number, tag.to_path AS effect
                FROM edges number
                JOIN edges tag ON tag.from_path = number.from_path AND tag.proof = 'proven' AND tag.json_pointer =
                    replace(number.json_pointer, '/PropertyEffects/0/TargetProperty', '/Path/Validations/0/serializableElementName')
                WHERE number.from_category = 'SettlementDescriptor' AND number.json_pointer LIKE '/Effects/%/PropertyEffects/0/TargetProperty'
                UNION
                SELECT number.to_key, own.to_path
                FROM edges own
                JOIN edges number ON number.from_path = own.to_path AND number.json_pointer LIKE '/Effects/%/PropertyEffects/%/TargetProperty'
                WHERE own.json_pointer LIKE '/OwnDescriptorReferences/%' AND own.proof = 'proven')
            SELECT DISTINCT own.from_path AS path, raised.number
            FROM raised JOIN edges own ON own.to_path = raised.effect AND own.proof = 'proven' AND own.json_pointer LIKE '/OwnDescriptorReferences/%'
            """;

    /** Each one that stands in the City adds its amount once more. */
    private static final String OWN_PRICE = """
            SELECT change.path, resource.to_path AS resource, one.value ->> '$.value' AS amount
            FROM derived_fields change
            JOIN json_each(change.value) one
            JOIN derived_links resource ON resource.path = change.path AND resource.field = 'priceChanges'
                AND resource.place = '$[' || one.key || '].resources[0]'
            WHERE change.field = 'priceChanges' AND one.value ->> '$.ofItself' AND one.value ->> '$.addsUp'
              AND one.value ->> '$.operation' = 'add'
            """;

    /** What an effect changes, and the highest price. They stay in the words of the rule. */
    private static final Pattern AT_THE_END = Pattern.compile(
            "( (\\+|less the) change to the District cost)?(, at most (\\d+|\\(\\d+ less the change to the District cost\\)))?$");
    private static final Pattern ALL_THE_SAME = Pattern.compile("(\\d+) × \\((.+) \\+ 1\\)");
    private static final Pattern PART = Pattern.compile("(\\d+) × (.+)");
    /** The first plural: "Lord's Estates", "monuments of this kind". */
    private static final Pattern PLURAL = Pattern.compile("^(.*?)(ies|(?<!')s)\\b");

    private record Count(String path, String number) {}

    private record OwnPrice(String path, String resource, BigDecimal amount) {}

    private record Rule(List<Input> inputs) {}

    /** @param atelierWord the word in the rule, for what the game has no word for */
    private record Input(@Nullable String property, @Nullable String word, @Nullable String atelierWord) {}

    private final Catalogue catalogue;
    private final Map<String, Rule> rules;
    private final Map<String, Set<String>> counts;
    private final Map<String, List<OwnPrice>> ownPrices;

    GrowthReader(Export export, Catalogue catalogue) {
        this.catalogue = catalogue;
        rules = export.field("ruleForm", Rule.class);
        counts = export.sql(COUNTS).query(Count.class).stream().collect(groupingBy(Count::number, mapping(Count::path, toSet())));
        ownPrices = export.sql(OWN_PRICE).query(OwnPrice.class).stream().collect(groupingBy(OwnPrice::path));
    }

    /** Whether it raises the prices of the others. */
    boolean countsAsBuilt(String path) {
        return counts.getOrDefault(BUILT, Set.of()).contains(path);
    }

    /** @param formula the record behind the rule */
    Optional<Growth> of(String path, @Nullable String formula, String rule) {
        String[] parts = AT_THE_END.matcher(rule).replaceFirst("").split(" \\+ (?!1\\))");
        Matcher allTheSame = ALL_THE_SAME.matcher(parts[0]);
        if (allTheSame.matches()) {
            Optional<Part> part = part(path, formula, allTheSame);
            return parts.length > 1 ? Optional.empty() : part.map(only -> new Growth(only.amount(), List.of(only)));
        }
        if (!parts[0].matches("\\d+")) {
            return Optional.empty();
        }
        var by = new ArrayList<Part>();
        for (String text : List.of(parts).subList(1, parts.length)) {
            Matcher matcher = PART.matcher(text);
            Optional<Part> part = matcher.matches() ? part(path, formula, matcher) : Optional.empty();
            if (part.isEmpty()) {
                return Optional.empty();
            }
            by.add(part.get());
        }
        return Optional.of(new Growth(Integer.parseInt(parts[0]), by));
    }

    private Optional<Part> part(String path, @Nullable String formula, Matcher amountAndWord) {
        String word = amountAndWord.group(2);
        return Optional.ofNullable(rules.get(formula)).stream().flatMap(rule -> rule.inputs.stream())
                .filter(input -> word.equals(input.atelierWord != null ? input.atelierWord : input.word))
                .flatMap(input -> Optional.ofNullable(counts.get(input.property)).stream()).findFirst()
                .map(counted -> new Part(Integer.parseInt(amountAndWord.group(1)), one(word), counted.contains(path)));
    }

    /** One of "Districts built": District. One of "Repositories": Repository. */
    private static String one(String many) {
        return PLURAL.matcher(many).replaceFirst(plural -> plural.group(1) + (plural.group(2).equals("ies") ? "y" : "")).replaceFirst(" built$", "");
    }

    /** For a District whose price in a resource grows with each one like it. */
    Optional<Growth> ofItself(String path, int amount, Ref resource) {
        return ownPrices.getOrDefault(path, List.of()).stream().filter(change -> catalogue.at(change.resource).filter(resource::equals).isPresent())
                .findFirst().map(change -> new Growth(amount, List.of(new Part(change.amount.intValueExact(), catalogue.at(path).orElseThrow().name(), true))));
    }
}
