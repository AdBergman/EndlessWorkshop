package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.faction.MajorFaction.Card;
import ewshop.domain.faction.Stance;
import ewshop.domain.faction.Stance.Aftermath;
import ewshop.domain.faction.Stance.Form;
import ewshop.domain.faction.Stance.Place;
import ewshop.domain.faction.Stance.Reach;
import ewshop.domain.faction.Stance.View;
import ewshop.gamefile.FactionActionReader.InState;
import ewshop.gamefile.StoryReader.Opening;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Predicate;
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

    /**
     * What a stance changes only through an action. The action names statuses that belong to it, and the stance applies their effects to the
     * empire. Where the action also puts a status of its own on something, an effect that does not ask for that status holds all the time.
     */
    private static final String THROUGH_AN_ACTION = """
            WITH own AS (
                SELECT action.from_path AS action, mark.to_key AS mark, scope.value ->> '$.receiver' AS receiver
                FROM edges action
                JOIN edges mark ON mark.from_path = action.to_path AND mark.json_pointer = '/Descriptor/serializableElementName'
                    AND mark.proof = 'proven'
                LEFT JOIN derived_fields scope ON scope.path = action.to_path AND scope.field = 'statusScope'
                WHERE action.from_category = 'EmpireActionDefinition' AND action.proof = 'proven'
                    AND action.json_pointer NOT LIKE '/RelatedStatuses/%'),
            change AS (
                SELECT action.from_path AS action, effect.path AS effect, part.value AS part,
                       row_number() OVER (PARTITION BY action.id, effect.path ORDER BY part.key, change.key) - 1 AS place,
                       count(*) OVER (PARTITION BY action.id, effect.path) AS changes
                FROM edges action
                JOIN edges descriptor ON descriptor.from_path = action.to_path AND descriptor.proof = 'proven'
                    AND descriptor.json_pointer = '/Descriptor/serializableElementName'
                JOIN records effect ON effect.path = descriptor.to_path, json_each(effect.json, '$.Effects') part,
                    json_each(part.value, '$.PropertyEffects') change
                WHERE action.from_category = 'EmpireActionDefinition' AND action.proof = 'proven'
                    AND action.json_pointer LIKE '/RelatedStatuses/%')
            SELECT change.action, change.effect, change.place, own.receiver, ifnull(json_array_length(said.value) = change.changes, 0) AS complete
            FROM change LEFT JOIN own ON own.action = change.action
                LEFT JOIN derived_fields said ON said.path = change.effect AND said.field = 'tooltipLines'
            WHERE own.action IS NULL OR EXISTS (SELECT 1 FROM json_each(change.part, '$.Path.Validations') asked
                WHERE asked.value ->> '$.serializableElementName' = own.mark AND asked.value ->> '$.Inverted' IS NOT 1)
            """;

    private static final String PROJECT = "EmpireProject";

    private record Opinion(String record, String name) {}

    /**
     * @param place    of the change in the effect, and of its line
     * @param receiver what the action puts its status on; null when it puts none on anything
     * @param complete the effect has a line for each of its changes
     */
    private record Through(String action, String effect, int place, @Nullable String receiver, boolean complete) {}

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
    /** By the path of the effect. */
    private final Map<String, List<Through>> throughActions;
    /** Effects of which nobody can tell which line belongs to which change. */
    private final Set<String> unclear;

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
        throughActions = export.sql(THROUGH_AN_ACTION).query(Through.class).stream().collect(groupingBy(Through::effect));
        unclear = throughActions.values().stream().flatMap(List::stream).filter(one -> !one.complete).map(Through::effect).collect(toSet());
        unclear.forEach(effect -> bad.report(effect + " has more or fewer lines than changes, so its lines are left out"));
        bad.reportIfNone("effect of a stance that an action brings about", throughActions.keySet().stream());
        export.needs("statusScope");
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
                holdsAllTheTime(state, ruled), ruled.stream().map(action -> view(action, closed, things)).toList()));
    }

    private List<EffectLine> holdsAllTheTime(String state, List<InState> ruled) {
        Set<String> actionPaths = ruled.stream().map(InState::action).collect(toSet());
        Stream<EffectLine> ofItself = lines(state, through -> actionPaths.contains(through.action), false);
        Set<String> actionKeys = actionPaths.stream().map(action -> catalogue.page(action).key()).collect(toSet());
        List<String> otherPrices = effects.applied(state, "CostModifiers").stream()
                .filter(change -> projectPrice(change).filter(price -> actionKeys.containsAll(price.target.names)).isEmpty()).toList();
        return EffectLine.withoutRepeats(Stream.concat(ofItself, effects.linesOf(otherPrices).stream()).toList());
    }

    /** @param wanted whether the lines are wanted that come about like this, or all others */
    private Stream<EffectLine> lines(String state, Predicate<Through> like, boolean wanted) {
        return effects.applied(state, "Descriptors").stream().filter(effect -> !unclear.contains(effect)).flatMap(effect -> {
            Set<Integer> places = throughActions.getOrDefault(effect, List.of()).stream().filter(like).map(Through::place).collect(toSet());
            return effects.linesOf(effect, place -> places.contains(place) == wanted).stream();
        });
    }

    private Optional<Place> where(String action) {
        return throughActions.values().stream().flatMap(List::stream).filter(one -> one.action.equals(action))
                .flatMap(one -> Stream.ofNullable(one.receiver)).findFirst()
                .map(receiver -> Json.word(Place.values(), receiver.toLowerCase(Locale.ROOT)));
    }

    private View view(InState action, Set<String> closed, Things things) {
        String opinion = Json.word(opinions, "EmpireActionState" + action.opinion());
        Map<String, String> places = links.get(action.state());
        Power[] all = powers.get(action.state());
        Optional<Integer> power = IntStream.range(0, all.length).boxed()
                .filter(index -> action.action().equals(places.get("$[" + index + "].action"))).findFirst();
        List<EffectLine> gives = EffectLine.withoutRepeats(lines(action.state(), through -> through.action.equals(action.action()), true).toList());
        return new View(catalogue.page(action.action()), opinion, closed.contains(action.opinion()), priceTimes(action),
                gives.isEmpty() ? Optional.empty() : where(action.action()), gives,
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
        return effects.applied(state, "CostModifiers").stream().flatMap(change -> projectPrice(change).stream());
    }

    private Optional<PriceChange> projectPrice(String path) {
        return Optional.ofNullable(priceChanges.get(path)).filter(change -> change.costType.equals(PROJECT) && change.operation.equals("multiply"))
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
