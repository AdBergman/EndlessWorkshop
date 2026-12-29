package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toCollection;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Active;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.AsTheGameHasIt;
import ewshop.domain.codex.Does;
import ewshop.domain.codex.Facts;
import ewshop.domain.codex.FileValue;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import ewshop.domain.faction.Population;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what only the Codex says: about statuses, traits for a faction of the player's own, and who has or gives a thing. */
final class CodexReader {
    /** Only a trait in the window where a player puts a faction together has a price there. */
    private static final String POINTS = """
            SELECT record.path, record.json ->> '$.Cost' AS number
            FROM derived_fields shown, json_each(shown.value, '$.windows') window JOIN records record ON record.path = shown.path
            WHERE shown.field = 'traitWindows' AND window.value = 'customFaction'
            """;

    /** What each part of an ability does. A rule of the battle has no parts. What never happens in the game does not count. */
    private static final String IN_BATTLE = """
            WITH parts AS (
                SELECT path, to_path AS part FROM derived_links WHERE field = 'abilityEffects'
                UNION SELECT path, path FROM derived_fields WHERE field = 'battleEffects')
            SELECT DISTINCT parts.path, effect.value ->> '$.kind' AS kind
            FROM parts JOIN derived_fields does ON does.path = parts.part AND does.field = 'battleEffects',
                 json_each(does.value, '$.groups') one, json_each(one.value, '$.effects') effect
            WHERE one.value ->> '$.never' IS NULL AND effect.value ->> '$.never' IS NULL
            """;

    /** Every unit has it from its class. What an ability adds stands with the ability. */
    private static final String VISION = """
            SELECT class.path, sum(change.value ->> '$.ConstantStack[0].RawValue') / 1000 AS number
            FROM derived_links class
            JOIN edges has ON has.from_path = class.to_path AND has.json_pointer LIKE '/DescriptorReferences/%' AND has.proof = 'proven'
            JOIN records effect ON effect.path = has.to_path, json_each(effect.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') change
            WHERE class.field = 'classAbilities' AND class.place LIKE '$.abilities[%'
                AND change.value ->> '$.TargetProperty' = 'VisionRange' AND change.value ->> '$.ToTargetOperation' = 0
                AND json_array_length(change.value, '$.RpnOperationStack') = 0 AND change.value ->> '$.ConstantStack[0].RawValue' % 1000 = 0
            GROUP BY class.path
            """;

    private static final String BASE_FOOD_COST = """
            SELECT kind.path, record.json ->> '$.BaseFoodCost.RawValue' / 1000 AS number
            FROM derived_fields kind JOIN records record ON record.path = kind.path
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'population'
                AND record.json ->> '$.BaseFoodCost.RawValue' > 0 AND record.json ->> '$.BaseFoodCost.RawValue' % 1000 = 0
            """;

    /** The game marks a text that is not finished with [TBD]. */
    private static final String DRAFTS = """
            SELECT shown.path FROM derived_fields shown
            JOIN texts ON texts.text_key = shown.value ->> '$.description' AND texts.ordinal = 0 AND texts.unfinished = 1
            WHERE shown.field = 'displayText'
            """;

    /** For the kinds of effect that a player would look for. What an ability does with a status is told by its relations. */
    private static final Map<String, Does> KINDS = Map.of("damage", Does.DAMAGE, "trueDamage", Does.DAMAGE, "heal", Does.HEAL,
            "shield", Does.SHIELD, "push", Does.PUSH, "teleport", Does.TELEPORT, "summon", Does.SUMMON);

    private record InBattle(String path, String kind) {}

    private record Numbered(String path, Integer number) {}

    private record EraEffect(@Nullable Integer era) {}

    private record VictoryCondition(String condition) {}

    private record OtherEntry(String path) {}

    private final Export export;
    private final Catalogue catalogue;
    private final EffectReader effects;
    private final ActiveReader actives;
    private final TraitReader traits;
    private final CouncilReader council;
    private final RichText texts;

    CodexReader(Export export, Catalogue catalogue, RichText texts, EffectReader effects, ActiveReader actives, TraitReader traits,
                CouncilReader council) {
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        this.effects = effects;
        this.actives = actives;
        this.traits = traits;
        this.council = council;
    }

    /** @param peopleOfNoFaction what the reader of the factions has left over */
    Facts read(List<Population> peopleOfNoFaction) {
        var battle = new BattleStatusReader(export, catalogue);
        List<Numbered> points = export.sql(POINTS).query(Numbered.class).list();
        export.bad().reportIfNone("price of a trait", points.stream());
        Map<String, VictoryCondition> inTheStandardGame = export.field("victoryCondition", VictoryCondition.class);
        var relations = new RelationReader(export, catalogue, traits);
        return new Facts(new StatusReader(export, catalogue, battle).read(),
                Stream.of(battle.relations(), relations.read(), whatAsksForThings(battle)).flatMap(List::stream).toList(), relations.named(),
                battle.rulesOfBattle(), actives(), does(battle.relations()), byRef(points.stream()),
                byRef(export.field("eraEffect", EraEffect.class).entrySet().stream().filter(effect -> effect.getValue().era != null)
                        .map(effect -> new Numbered(effect.getKey(), effect.getValue().era))),
                council.read(), CouncilReader.kindsOfCouncilor(export),
                catalogue.listed(Kind.VICTORY_CONDITION).stream().filter(way -> !inTheStandardGame.containsKey(way.path()))
                        .map(Catalogue.Entry::ref).collect(toSet()),
                sameActions(), numbers("Vision Range of a unit", VISION), numbers("Food that a population costs", BASE_FOOD_COST), peopleOfNoFaction,
                valuesOfTheFile(battle), drafts(), inTheGame());
    }

    /** Whatever is wrong with the file here, the site starts. Then the pages only do not say what depends on a thing. */
    private List<Relation> whatAsksForThings(BattleStatusReader battle) {
        return export.bad().leaveOutIfBad("What asks for things", "all of it",
                () -> new AskingReader(export, catalogue, effects, traits, battle).read()).orElse(List.of());
    }

    private Map<Ref, List<FileValue>> valuesOfTheFile(BattleStatusReader battle) {
        return export.bad().leaveOutIfBad("The numbers as the file has them", "all of them",
                () -> new FileValueReader(export, catalogue, effects, battle).read()).orElse(Map.of());
    }

    private Map<Ref, AsTheGameHasIt> inTheGame() {
        return catalogue.all().stream().map(entry -> Map.entry(entry.ref(), ByHand.inTheGame(entry.ref()).withOutOfDate(entry.outOfDate().flatMap(texts::read))))
                .filter(one -> !one.getValue().isTheSame()).collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private Set<Ref> drafts() {
        return export.sql(DRAFTS).query(String.class).stream().flatMap(path -> catalogue.at(path).stream()).collect(toSet());
    }

    private Map<Ref, Integer> numbers(String what, String sql) {
        List<Numbered> numbers = export.sql(sql).query(Numbered.class).list();
        export.bad().reportIfNone(what, numbers.stream());
        return byRef(numbers.stream());
    }

    private Map<Ref, Ref> sameActions() {
        return export.field("sameAction", OtherEntry[].class).entrySet().stream()
                .flatMap(entry -> catalogue.at(entry.getKey()).stream().map(ref -> Map.entry(ref, first(ref, entry.getValue()))))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private Ref first(Ref action, OtherEntry[] others) {
        return Stream.concat(Stream.of(action), Stream.of(others).flatMap(other -> catalogue.at(other.path).stream())).min(comparing(Ref::key))
                .orElseThrow();
    }

    private Map<Ref, Active> actives() {
        return catalogue.all().stream().filter(entry -> entry.ref().kind() == Kind.ABILITY)
                .flatMap(entry -> export.bad().leaveOutIfBad(entry.path(), "use in a battle", () -> actives.of(entry.path())).stream()
                        .flatMap(Optional::stream).map(active -> Map.entry(entry.ref(), active)))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    private Map<Ref, Set<Does>> does(List<Relation> inBattle) {
        List<InBattle> effects = export.sql(IN_BATTLE).query(InBattle.class).list();
        KINDS.keySet().forEach(kind -> export.bad().reportIfNone("effect of a battle that is called " + kind,
                effects.stream().filter(effect -> effect.kind.equals(kind))));
        return Stream.concat(
                        effects.stream().filter(effect -> KINDS.containsKey(effect.kind))
                                .flatMap(effect -> catalogue.at(effect.path).stream().map(ability -> Map.entry(ability, KINDS.get(effect.kind)))),
                        inBattle.stream().map(one ->
                                Map.entry(one.by(), one.way() == Way.TAKES_AWAY ? Does.TAKES_STATUS_AWAY : Does.GIVES_STATUS)))
                .collect(groupingBy(Map.Entry::getKey, mapping(Map.Entry::getValue, toCollection(() -> EnumSet.noneOf(Does.class)))));
    }

    private Map<Ref, Integer> byRef(Stream<Numbered> all) {
        return all.flatMap(one -> catalogue.at(one.path).stream().map(ref -> Map.entry(ref, one.number)))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }
}
