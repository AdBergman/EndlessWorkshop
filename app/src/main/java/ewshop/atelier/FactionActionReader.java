package ewshop.atelier;

import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import com.fasterxml.jackson.annotation.JsonProperty;
import ewshop.atelier.EffectReader.Given;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.faction.FactionAction;
import ewshop.core.faction.FactionAction.Price;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what only the empires of one faction can do. */
final class FactionActionReader {
    /** What the game says about an action that is a project, before it is begun. No record leads to it: it is named like the action itself. */
    private static final String PROJECT_TEXTS = """
            SELECT action.path, said.text
            FROM derived_fields action
                JOIN derived_fields shown ON shown.path = action.path AND shown.field = 'displayText'
                JOIN texts said ON said.text_key =
                    substr(shown.value ->> '$.title', 1, instr(shown.value ->> '$.title', '_')) || 'IsEmpireProjectActionReady'
                    AND said.ordinal = 0 AND said.unfinished = 0
            WHERE action.field = 'factionAction'
            """;
    /** Where the running game writes what the project takes from the empire. */
    private static final String WHAT_IS_PAID = "{1}";

    private record ProjectText(String path, String text) {}

    /** @param words the amount, or the rule for it; without them the value counts */
    private record Amount(@Nullable BigDecimal value, @Nullable String words) {
        String text() {
            return words != null ? words : Objects.requireNonNull(value, "has a price without an amount").toPlainString();
        }
    }

    /** It is paid from what the empire makes each turn, not from what it has. */
    private record Project(String resource, Amount amount) {}

    private record StateRule(String state) {}

    /**
     * The file writes a null for a price that an action does not have. One that is not there at all is missing, not free.
     *
     * @param resources no action costs one so far, and the site would not say it
     */
    private record Definition(@JsonProperty(required = true) @Nullable Amount money, @JsonProperty(required = true) @Nullable Amount influence,
                              @JsonProperty(required = true) @Nullable Amount cooldown, List<Object> resources,
                              @Nullable Project project, List<StateRule> factionStates) {}

    /** @param opinion the export's word for what the clergy thinks of the action while the empire is in this state */
    record InState(String action, String state, String opinion) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final EffectReader effects;
    private final CostReader costs;
    private final RiseReader rises;
    private final ActionNumberReader numbers;
    private final BadRecords bad;
    private final Map<String, Definition> definitions;
    private final Map<String, Map<String, String>> links;
    private final Map<String, String> projectTexts;
    /** By the path of the action. */
    private final Map<String, List<InState>> states = new TreeMap<>();

    FactionActionReader(Export export, Catalogue catalogue, RichText texts, EffectReader effects, CostReader costs, RiseReader rises) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.effects = effects;
        this.costs = costs;
        this.rises = rises;
        numbers = new ActionNumberReader(export, texts);
        bad = export.bad();
        definitions = export.field("factionAction", Definition.class);
        links = export.links("factionAction");
        projectTexts = export.sql(PROJECT_TEXTS).query(ProjectText.class).stream().collect(toMap(ProjectText::path, ProjectText::text));
        definitions.forEach((path, action) -> bad.leaveOutIfBad(path, "states of a faction action",
                () -> inStates(path, action.factionStates, links.getOrDefault(path, Map.of()))).ifPresent(found -> states.put(path, found)));
        bad.reportIfNone("faction action that is a project", definitions.values().stream().filter(one -> one.project != null));
    }

    /**
     * An action belongs to a faction if something of the faction gives it. Some are given by nothing: they hang on a state of the empire, and
     * a trait of the faction sets that state.
     *
     * @param givers the paths of the traits and gauges of a faction
     */
    List<FactionAction> of(List<String> givers, Things things) {
        return pathsOf(givers).flatMap(action -> bad.leaveOutIfBad(action, "faction action", () -> action(action, things)).stream()).toList();
    }

    /** The one line that speaks of the paying. The others are for the panel of a running game. */
    Optional<List<Piece>> howProjectsArePaid(List<String> givers) {
        return pathsOf(givers).filter(action -> definitions.get(action).project != null && projectTexts.containsKey(action)).findFirst()
                .flatMap(action -> projectTexts.get(action).lines().filter(line -> line.contains(WHAT_IS_PAID)).findFirst()
                        .flatMap(line -> texts.read(line.replace(WHAT_IS_PAID, costs.currency(definitions.get(action).project.resource).name()))));
    }

    Optional<Integer> highestLevel(Ref faction, List<String> givers) {
        return numbers.highestLevel(faction, pathsOf(givers).toList());
    }

    private Stream<String> pathsOf(List<String> givers) {
        Set<String> given = givenBy(givers);
        return states.keySet().stream().filter(action -> given.contains(action) || isRuledBy(given, action));
    }

    /** What the actions of a faction are in each of the states that rule them. */
    List<InState> inStates(List<String> givers) {
        Set<String> given = givenBy(givers);
        return states.keySet().stream().filter(action -> isRuledBy(given, action)).flatMap(action -> states.get(action).stream()).toList();
    }

    /** The paths of everything that the traits and gauges of a faction give, the state of an empire included. */
    Set<String> givenBy(List<String> givers) {
        return givers.stream().flatMap(giver -> effects.given(giver).stream()).map(Given::target).filter(Objects::nonNull)
                .collect(toSet());
    }

    private boolean isRuledBy(Set<String> given, String action) {
        return states.get(action).stream().anyMatch(state -> given.contains(state.state));
    }

    private static List<InState> inStates(String action, List<StateRule> rules, Map<String, String> links) {
        return IntStream.range(0, rules.size())
                .mapToObj(index -> new InState(action, links.get("$.factionStates[" + index + "].factionState"), rules.get(index).state)).toList();
    }

    private FactionAction action(String path, Things things) {
        Definition action = definitions.get(path);
        if (!action.resources.isEmpty()) {
            throw new IllegalStateException("costs a resource, and the site does not say that");
        }
        var ref = catalogue.page(path);
        List<Price> prices = Stream.of(
                Stream.ofNullable(action.money).map(amount -> price(path, "$.money", amount, "Dust")),
                Stream.ofNullable(action.influence).map(amount -> price(path, "$.influence", amount, "Influence")),
                Stream.ofNullable(action.project).map(project -> price(path, "$.project.amount", project.amount, project.resource)))
                .flatMap(all -> all).toList();
        List<Piece> text = things.find(ref.key()).orElseThrow().text()
                .orElseThrow(() -> new IllegalStateException("does not say what it does"));
        return new FactionAction(ref, text, prices, Optional.ofNullable(action.cooldown).map(Amount::text), numbers.of(path));
    }

    private Price price(String path, String place, Amount amount, String currency) {
        String formula = links.getOrDefault(path, Map.of()).get(place + ".formula");
        return new Price(amount.text(), costs.currency(currency), rises.of(formula, amount.text()));
    }
}
