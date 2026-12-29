package ewshop.gamefile;

import ewshop.domain.faction.Rise;
import ewshop.domain.faction.Rise.Part;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the rule for a price that rises evenly. A rule is understood completely, or it has no parts at all. */
final class RiseReader {
    /** Everybody of a population adds a fixed number to one that a rule asks for. */
    private static final String ADDED_BY_A_POPULATION = """
            SELECT change.value ->> '$.TargetProperty' AS property, worker.from_path AS population,
                   change.value ->> '$.ConstantStack[0].RawValue' / 1000 AS amount
            FROM edges worker
            JOIN records effect ON effect.path = worker.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change
            WHERE worker.json_pointer LIKE '/WorkerDescriptors/%' AND worker.proof = 'proven'
                AND change.value ->> '$.ToTargetOperation' = 0 AND json_array_length(change.value, '$.RpnOperationStack') = 0
                AND json_array_length(part.value, '$.Path.Validations') = 0 AND change.value ->> '$.ConstantStack[0].RawValue' % 1000 = 0
            """;

    private static final Pattern LIMITED = Pattern.compile("(.+), at most (\\d+)");
    /** "50 × (level of the Wish + 1)", or the other way round. */
    private static final Pattern ONE_MORE = Pattern.compile("(\\d+) × \\((.+) \\+ 1\\)");
    private static final Pattern ONE_FIRST = Pattern.compile("\\(1 \\+ (.+)\\)$");
    /** "50 × (Era - 1)": nothing in the first Era. */
    private static final Pattern ONE_LESS = Pattern.compile("(\\d+) × \\((.+) - 1\\)");
    private static final Pattern WITH_A_FACTOR = Pattern.compile("\\((.+)\\) × ([^()]+)");
    private static final Pattern PART = Pattern.compile("(\\d+) (?:×|per) (.+)");
    private static final String ERA = "EraLevel";
    private static final String PLUS_OUTSIDE_BRACKETS = " \\+ (?![^(]*\\))";

    private record Added(String property, String population, int amount) {}

    private record Rule(List<Input> inputs) {}

    /** @param atelierWord the word in the rule, for what the game has no word for */
    private record Input(@Nullable String property, @Nullable String word, @Nullable String atelierWord) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Map<String, Rule> rules;
    private final List<Added> added;

    RiseReader(Export export, Catalogue catalogue, RichText texts) {
        this.catalogue = catalogue;
        this.texts = texts;
        rules = export.field("ruleForm", Rule.class);
        added = export.sql(ADDED_BY_A_POPULATION).query(Added.class).list();
    }

    /** @param formula the record behind the rule */
    Optional<Rise> of(@Nullable String formula, String words) {
        Matcher factor = WITH_A_FACTOR.matcher(words);
        if (factor.matches() && inputs(formula, factor.group(2)).findAny().isPresent()) {
            return of(formula, factor.group(1)).map(rise -> new Rise(rise.base(), rise.by(), rise.most(), Optional.of(factor.group(2))));
        }
        Matcher limited = LIMITED.matcher(words);
        Optional<Integer> most = limited.matches() ? Optional.of(Integer.valueOf(limited.group(2))) : Optional.empty();
        int base = 0;
        var by = new ArrayList<Part>();
        for (String text : (most.isPresent() ? limited.group(1) : words).split(PLUS_OUTSIDE_BRACKETS)) {
            Matcher oneMore = ONE_MORE.matcher(ONE_FIRST.matcher(text).replaceFirst("($1 + 1)"));
            Matcher oneLess = ONE_LESS.matcher(text);
            Matcher part = oneMore.matches() ? oneMore : oneLess.matches() ? oneLess : PART.matcher(text);
            if (text.matches("\\d+")) {
                base += Integer.parseInt(text);
            } else if (part.matches() && inputs(formula, part.group(2)).findAny().isPresent()) {
                by.add(new Part(Integer.parseInt(part.group(1)), Optional.of(part.group(2)),
                        inputs(formula, part.group(2)).anyMatch(input -> ERA.equals(input.property))));
                base += Integer.parseInt(part.group(1)) * (part == oneMore ? 1 : part == oneLess ? -1 : 0);
            } else {
                List<Part> populations = inputs(formula, text).flatMap(input -> added.stream().filter(one -> one.property.equals(input.property)))
                        .map(one -> new Part(one.amount, Optional.of(catalogue.page(one.population).name()))).toList();
                if (populations.isEmpty()) {
                    return Optional.empty();
                }
                by.addAll(populations);
            }
        }
        return by.isEmpty() ? Optional.empty() : Optional.of(new Rise(base, by, most, Optional.empty()));
    }

    private Stream<Input> inputs(@Nullable String formula, String word) {
        return Optional.ofNullable(rules.get(formula)).stream().flatMap(rule -> rule.inputs.stream())
                .filter(input -> texts.plain(input.atelierWord != null ? input.atelierWord : input.word).filter(word::equals).isPresent());
    }
}
