package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;

import ewshop.domain.Ref;
import ewshop.domain.faction.FactionAction.Number;
import ewshop.domain.faction.FactionAction.Unit;
import ewshop.domain.faction.Rise;
import ewshop.domain.faction.Rise.Part;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads how much an action does, how far, how long and how likely, and how high the level can get that this grows with. */
final class ActionNumberReader {
    /** Some numbers stand on an effect that the faction always has. No record leads to it: it is named after the action. */
    private static final String ON_AN_EFFECT = """
            SELECT action.path AS action, line.value ->> '$.key' AS property, line.value ->> '$.words' AS rule, name.text AS name
            FROM derived_fields action
            JOIN derived_fields effect ON effect.key = 'Effect_' || action.key AND effect.field = 'tooltipLines', json_each(effect.value) line
            JOIN edges word ON word.from_category = 'PropertyMapperCollection' AND word.from_key = line.value ->> '$.key'
                AND word.json_pointer = '/Localization' AND word.proof = 'proven'
            JOIN texts name ON name.text_key = word.to_key AND name.ordinal = 0 AND name.unfinished = 0
            WHERE action.field = 'factionAction'
            """;

    /**
     * What the price of an action counts can be the level of one District. That is as high as the District can be levelled up, and not every
     * faction can do that to the end.
     */
    private static final String HIGHEST_LEVELS = """
            WITH RECURSIVE stage AS (
                SELECT DISTINCT formula.path AS action, carrier.from_path AS first, carrier.from_path AS district, faction.key AS faction,
                       1 AS level
                FROM derived_links formula
                JOIN derived_fields rule ON rule.path = formula.to_path AND rule.field = 'ruleForm', json_each(rule.value, '$.inputs') counted
                JOIN edges raises ON raises.to_category = 'PropertyMapperCollection' AND raises.to_key = counted.value ->> '$.property'
                    AND raises.json_pointer LIKE '/Effects/%/TargetProperty' AND raises.proof = 'proven'
                JOIN edges carrier ON carrier.to_path = raises.from_path AND carrier.json_pointer LIKE '/OwnDescriptorReferences/%'
                    AND carrier.proof = 'proven'
                JOIN derived_fields once ON once.path = carrier.from_path AND once.field = 'uniqueness'
                    AND once.value ->> '$.value' = 'onePerEmpire'
                JOIN derived_fields faction ON faction.category = 'FactionDefinition' AND faction.field = 'recordKind'
                WHERE formula.field = 'factionAction' AND formula.place = '$.project.amount.formula'
                UNION ALL
                SELECT stage.action, stage.first, next.to_path, stage.faction, stage.level + 1
                FROM stage JOIN derived_fields up ON up.path = stage.district AND up.field = 'levelUp'
                JOIN derived_links next ON next.path = up.path AND next.field = 'levelUp' AND next.place = '$.next'
                WHERE json_extract(up.value, '$.factions.' || stage.faction) IS NOT NULL)
            SELECT action, faction, max(level) AS level FROM stage GROUP BY action, faction HAVING count(DISTINCT first) = 1
            """;

    /** The other amounts of an action stand in its text, or the file has no word that says what they are. */
    private static final Map<String, Unit> BY_FIELD = Map.of("DamageRPN", Unit.DAMAGE, "DamageOnArmies", Unit.DAMAGE, "EffectRange", Unit.RANGE);
    private static final Map<String, Unit> BY_PROPERTY =
            Map.of("ActionLight03NeverEndingDayDuration", Unit.TURNS, "ActionLand01RiftCreationChance", Unit.PERCENT);

    /** "+(5 + 5 × Holy Oculum level) Eternal Sunshine Duration" */
    private static final Pattern BY_LEVEL =
            Pattern.compile("\\+\\((?<base>[\\d.]+) (?<sign>[+-]) (?<step>[\\d.]+) × (?<per>[^()]+)\\) .+", Pattern.DOTALL);
    private static final Pattern NUMBER = Pattern.compile("\\d+");

    private record OnAnEffect(String action, String property, @Nullable String rule, String name) {}

    private record Highest(String action, String faction, int level) {}

    private record Amounts(@Nullable List<Field> amounts) {}

    private record Field(String field, Amount amount) {}

    private record Amount(@Nullable String words) {}

    private record Rule(List<Input> inputs) {}

    /** @param atelierWord for what the game has no word for */
    private record Input(@Nullable String atelierWord) {}

    private final RichText texts;
    private final Map<String, Amounts> amounts;
    private final Map<String, Map<String, String>> links;
    private final Map<String, Rule> rules;
    private final Map<String, List<OnAnEffect>> onAnEffect;
    private final List<Highest> highest;

    ActionNumberReader(Export export, RichText texts) {
        this.texts = texts;
        amounts = export.field("factionAction", Amounts.class);
        links = export.links("factionAction");
        rules = export.field("ruleForm", Rule.class);
        onAnEffect = export.sql(ON_AN_EFFECT).query(OnAnEffect.class).stream().filter(one -> BY_PROPERTY.containsKey(one.property))
                .collect(groupingBy(OnAnEffect::action));
        highest = export.sql(HIGHEST_LEVELS).query(Highest.class).list();
        export.bad().reportIfNone("number of an action that grows with a level", onAnEffect.keySet().stream());
        export.bad().reportIfNone("highest level that the actions of a faction grow with", highest.stream());
    }

    List<Number> of(String action) {
        var numbers = new ArrayList<Number>();
        List<Field> fields = Optional.ofNullable(amounts.get(action)).map(Amounts::amounts).orElse(List.of());
        for (int index = 0; index < fields.size(); index++) {
            Field field = fields.get(index);
            if (BY_FIELD.containsKey(field.field)) {
                String formula = links.getOrDefault(action, Map.of()).get("$.amounts[" + index + "].amount.formula");
                numbers.add(new Number(BY_FIELD.get(field.field), Optional.empty(), sum(field.amount.words, formula)));
            }
        }
        onAnEffect.getOrDefault(action, List.of()).forEach(one -> numbers.add(byLevel(one)));
        return numbers;
    }

    /** @param actions the paths of the actions of a faction; empty when they do not agree */
    Optional<Integer> highestLevel(Ref faction, List<String> actions) {
        List<Integer> levels = highest.stream().filter(one -> one.faction.equals(faction.key()) && actions.contains(one.action))
                .map(Highest::level).distinct().toList();
        return levels.size() == 1 ? Optional.of(levels.getFirst()) : Optional.empty();
    }

    /**
     * "150", "level of the Wish + 1" or "100 + Wrath of the Skies". What the game has a word for has a line of its own where it is given:
     * "+100 Wrath of the Skies". So only the rest stands here.
     */
    private Rise sum(@Nullable String words, @Nullable String formula) {
        int base = 0;
        var by = new ArrayList<Part>();
        for (String part : Optional.ofNullable(words).orElseThrow(() -> new IllegalStateException("has a number without an amount")).split(" \\+ ")) {
            if (NUMBER.matcher(part).matches()) {
                base += Integer.parseInt(part);
            } else if (part.contains("×") || part.contains("(")) {
                throw new IllegalStateException("has a number with a rule that the site does not know: " + words);
            } else if (atelierWords(formula).anyMatch(part::equals)) {
                by.add(new Part(1, Optional.of(part)));
            }
        }
        return new Rise(base, by, Optional.empty(), Optional.empty());
    }

    private Stream<String> atelierWords(@Nullable String formula) {
        return Optional.ofNullable(formula).map(rules::get).stream().flatMap(rule -> rule.inputs.stream())
                .flatMap(input -> Stream.ofNullable(input.atelierWord));
    }

    private Number byLevel(OnAnEffect number) {
        Unit unit = BY_PROPERTY.get(number.property);
        Matcher rule = BY_LEVEL.matcher(Optional.ofNullable(number.rule).orElse(""));
        if (!rule.matches()) {
            throw new IllegalStateException("has a number with a rule that the site does not know: " + number.rule);
        }
        int times = unit == Unit.PERCENT ? 100 : 1;
        int step = whole(rule.group("step"), times) * (rule.group("sign").equals("-") ? -1 : 1);
        // The game ends one of these names with a full stop.
        Optional<String> name = texts.plain(number.name).map(words -> words.replaceFirst("\\.$", ""));
        return new Number(unit, name, new Rise(whole(rule.group("base"), times), List.of(new Part(step, texts.plain(rule.group("per")))),
                Optional.empty(), Optional.empty()));
    }

    private static int whole(String number, int times) {
        return new BigDecimal(number).multiply(BigDecimal.valueOf(times)).intValueExact();
    }
}
