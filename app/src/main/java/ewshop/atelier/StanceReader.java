package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.atelier.FactionActionReader.InState;
import ewshop.atelier.StoryReader.Opening;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.faction.MajorFaction.Card;
import ewshop.core.faction.Stance;
import ewshop.core.faction.Stance.Aftermath;
import ewshop.core.faction.Stance.Form;
import ewshop.core.faction.Stance.Reach;
import ewshop.core.faction.Stance.View;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the stances of an empire: states that the story puts it into, and that change what its actions do. */
final class StanceReader {
    /** The record with the words for an opinion is named after it, as the words for a field of technologies are. */
    private static final String OPINIONS = """
            SELECT opinion.from_key AS record, name.text AS name
            FROM edges opinion JOIN texts name ON name.text_key = opinion.to_key AND name.ordinal = 0 AND name.unfinished = 0
            WHERE opinion.from_category = 'EmpireActionStateUIMappers' AND opinion.json_pointer = '/RawTitle' AND opinion.proof = 'proven'
            """;

    private static final String PROJECT = "EmpireProject";

    private record Opinion(String record, String name) {}

    private record Consequence(String on, @Nullable Integer turns) {}

    /** @param action null when it holds for all of them */
    private record Power(@Nullable String action, List<Consequence> statuses, double councilEventChance) {}

    private record Target(@Nullable List<String> names) {}

    private record PriceChange(String costType, String operation, BigDecimal value, @Nullable Target target) {}

    private record Found(String name, Opening first, Form form) {}

    private final Catalogue catalogue;
    private final NamesWithoutPage names;
    private final EffectReader effects;
    private final FactionActionReader actions;
    private final StoryReader stories;
    private final BadRecords bad;
    private final Map<String, String> opinions;
    private final Map<String, Power[]> powers;
    private final Map<String, Map<String, String>> links;
    private final Map<String, PriceChange> priceChanges;

    StanceReader(Export export, Catalogue catalogue, NamesWithoutPage names, EffectReader effects, FactionActionReader actions,
                 StoryReader stories) {
        this.catalogue = catalogue;
        this.names = names;
        this.effects = effects;
        this.actions = actions;
        this.stories = stories;
        bad = export.bad();
        opinions = export.sql(OPINIONS).query(Opinion.class).stream().collect(toMap(Opinion::record, Opinion::name, (first, _) -> first));
        powers = export.field("powerEffects", Power[].class);
        links = export.links("powerEffects");
        priceChanges = export.field("costModifier", PriceChange.class);
        bad.reportIfNone("status that ends after some turns", powers.values().stream().flatMap(Stream::of)
                .flatMap(power -> power.statuses.stream()).filter(status -> status.turns != null));
        bad.reportIfNone("effect of a stance", powers.keySet().stream().flatMap(state -> effects.applied(state, "Descriptors").stream()));
        bad.reportIfNone("price that a stance changes", powers.keySet().stream().flatMap(state -> projectPrices(state)));
    }

    /** A trait of the faction puts its empire into a state. The game has words for it, and none of its actions can be done there. */
    Optional<Card> before(List<String> givers) {
        Set<String> atTheStart = actions.givenBy(givers);
        return actions.inStates(givers).stream().map(InState::state).filter(atTheStart::contains).findFirst()
                .flatMap(state -> bad.leaveOutIfBad(state, "time before the first stance", () -> new Card(names.name(state),
                        names.text(state).orElseThrow(() -> new IllegalStateException("does not say what an empire can do")))));
    }

    /** @param givers the paths of the traits and gauges of a faction */
    List<Stance> of(List<String> givers, Things things) {
        Map<String, List<InState>> byState = actions.inStates(givers).stream().collect(groupingBy(InState::state));
        Set<String> atTheStart = actions.givenBy(givers);
        // Before the first stance no action can be done, so the opinion they have then is the one that forbids them.
        Set<String> closed = byState.keySet().stream().filter(atTheStart::contains).flatMap(state -> byState.get(state).stream())
                .map(InState::opinion).collect(toSet());
        List<Found> forms = byState.keySet().stream().filter(state -> !atTheStart.contains(state) && !stories.neverLeadsTo(state)).sorted()
                .flatMap(state -> bad.leaveOutIfBad(state, "stance", () -> form(state, byState.get(state), closed, things)).stream())
                .sorted(Comparator.comparing(Found::first, Opening.IN_ORDER)).toList();
        return forms.stream().collect(groupingBy(Found::name, LinkedHashMap::new, toList())).entrySet().stream()
                .map(stance -> new Stance(stance.getKey(), stance.getValue().stream().map(Found::form).toList())).toList();
    }

    private Found form(String state, List<InState> ruled, Set<String> closed, Things things) {
        List<Opening> openings = stories.openingsOf(state);
        if (openings.isEmpty()) {
            throw new IllegalStateException("is a stance that no quest leads to");
        }
        if (Stream.of(powers.get(state)).anyMatch(power -> power.action == null)) {
            throw new IllegalStateException("does something for every action, and the site does not say that");
        }
        return new Found(names.name(state), openings.getFirst(), new Form(openings.stream().map(Opening::toPage).distinct().toList(),
                effects.linesOf(effects.applied(state, "Descriptors", "CostModifiers")),
                ruled.stream().map(action -> view(action, closed, things)).toList()));
    }

    private View view(InState action, Set<String> closed, Things things) {
        String opinion = Json.word(opinions, "EmpireActionState" + action.opinion());
        Map<String, String> places = links.get(action.state());
        Power[] all = powers.get(action.state());
        Optional<Integer> power = IntStream.range(0, all.length).boxed()
                .filter(index -> action.action().equals(places.get("$[" + index + "].action"))).findFirst();
        return new View(catalogue.page(action.action()), opinion, closed.contains(action.opinion()), priceTimes(action),
                power.map(index -> aftermaths(all[index], "$[" + index + "]", places, things)).orElse(List.of()),
                power.map(index -> all[index].councilEventChance).filter(chance -> chance > 0));
    }

    private Optional<BigDecimal> priceTimes(InState action) {
        String key = catalogue.page(action.action()).key();
        return projectPrices(action.state()).filter(change -> change.target.names.contains(key)).map(PriceChange::value)
                .reduce(BigDecimal::multiply);
    }

    /** What the state does to the price of a project, which is what all actions are that the clergy has a word for. */
    private Stream<PriceChange> projectPrices(String state) {
        return effects.applied(state, "CostModifiers").stream().map(priceChanges::get).filter(Objects::nonNull)
                .filter(change -> change.costType.equals(PROJECT) && change.operation.equals("multiply"))
                .filter(change -> change.target != null && change.target.names != null);
    }

    private List<Aftermath> aftermaths(Power power, String place, Map<String, String> places, Things things) {
        return IntStream.range(0, power.statuses.size()).mapToObj(index -> {
            Ref status = catalogue.page(places.get(place + ".statuses[" + index + "].status"));
            Thing said = things.find(status.key()).orElseThrow();
            Consequence consequence = power.statuses.get(index);
            return new Aftermath(status, Json.word(Reach.values(), consequence.on), Optional.ofNullable(consequence.turns), said.text(),
                    said.effects());
        }).toList();
    }
}
