package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.Active;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.codex.Facts;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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

    private record Numbered(String path, Integer number) {}

    private record EraEffect(@Nullable Integer era) {}

    private record VictoryCondition(String condition) {}

    private record OtherEntry(String path) {}

    private final Export export;
    private final Catalogue catalogue;
    private final ActiveReader actives;
    private final TraitReader traits;

    CodexReader(Export export, Catalogue catalogue, ActiveReader actives, TraitReader traits) {
        this.export = export;
        this.catalogue = catalogue;
        this.actives = actives;
        this.traits = traits;
    }

    Facts read() {
        var battle = new BattleStatusReader(export, catalogue);
        List<Numbered> points = export.sql(POINTS).query(Numbered.class).list();
        export.bad().reportIfNone("price of a trait", points.stream());
        Map<String, VictoryCondition> inTheStandardGame = export.field("victoryCondition", VictoryCondition.class);
        var relations = new RelationReader(export, catalogue, traits);
        return new Facts(new StatusReader(export, catalogue, battle).read(),
                Stream.concat(battle.relations().stream(), relations.read().stream()).toList(), relations.named(),
                battle.rulesOfBattle(), actives(), byRef(points.stream()),
                byRef(export.field("eraEffect", EraEffect.class).entrySet().stream().filter(effect -> effect.getValue().era != null)
                        .map(effect -> new Numbered(effect.getKey(), effect.getValue().era))),
                catalogue.listed(Kind.VICTORY_CONDITION).stream().filter(way -> !inTheStandardGame.containsKey(way.path()))
                        .map(Catalogue.Entry::ref).collect(toSet()),
                sameActions());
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

    private Map<Ref, Integer> byRef(Stream<Numbered> all) {
        return all.flatMap(one -> catalogue.at(one.path).stream().map(ref -> Map.entry(ref, one.number)))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }
}
