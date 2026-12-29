package ewshop.gamefile;

import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.partitioningBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Ref;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Lasts;
import ewshop.domain.codex.Relation.Reach;
import ewshop.domain.codex.Relation.Way;
import ewshop.domain.codex.Status.End;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * Reads which status an ability brings in a battle, and what takes it away. The game splits an ability into parts, and only a part says what it
 * does. That a part names a status is not enough: it can also ask for it.
 */
final class BattleStatusReader {
    /** What the game applies to every unit, such as what a Forest does. An ability that somebody has is of another type. */
    private static final String RULES = "SELECT path FROM records WHERE asset_type LIKE '%.BattleAbilityDefinition,%'";

    private static final String ADDS = "addStatus";
    private static final String REMOVES = "removeStatus";
    private static final String TELEPORTS = "teleport";
    private static final String WHEN_DEFENDING = "when defending";

    /** The numbers of the export for whom an effect starts from. A skill that a player uses has none: the player chooses the target. */
    private static final Map<Integer, Reach> STARTS_FROM = Map.of(1, Reach.ITSELF, 2, Reach.ATTACKER, 3, Reach.TARGET);

    /** Its receivers are a sum of these: first those around whom the effect starts from, then those around the unit that has the ability. */
    private static final Map<Reach, Map<Integer, Reach>> AROUND_THE_START = Map.of(
            Reach.ITSELF, Map.of(1, Reach.ITSELF, 2, Reach.ALLIES, 4, Reach.ENEMIES, 8, Reach.ALLIES_BESIDE_IT, 32, Reach.ENEMIES_BESIDE_IT),
            Reach.TARGET, Map.of(1, Reach.TARGET, 2, Reach.ALLIES_OF_TARGET, 4, Reach.ENEMIES_OF_TARGET, 8, Reach.ALLIES_BESIDE_TARGET,
                    32, Reach.ENEMIES_BESIDE_TARGET),
            Reach.ATTACKER, Map.of(1, Reach.ATTACKER));
    private static final Map<Integer, Reach> AROUND_THE_USER = Map.of(16, Reach.ITSELF, 64, Reach.ALLIES_BESIDE_IT, 128, Reach.ENEMIES_BESIDE_IT);

    private record Whole(List<Part> parts) {}

    private record Part(@Nullable List<String> kinds, @Nullable Target target) {
        boolean teleportsToAnEmptyTile() {
            return target != null && target.emptyTile && !target.ownUnits && !target.otherUnits && kinds != null && kinds.contains(TELEPORTS);
        }
    }

    private record Target(boolean emptyTile, boolean ownUnits, boolean otherUnits) {}

    private record BattleEffects(List<Group> groups) {}

    private record Group(@Nullable Event event, @Nullable Who mainTarget, @Nullable Asked onlyIf, @Nullable Boolean never, List<Effect> effects) {}

    private record Event(String plain) {}

    private record Who(@Nullable Integer code) {}

    private record Asked(List<Condition> conditions) {}

    private record Condition(@Nullable String plain, @Nullable Boolean not) {}

    private record Effect(String kind, @Nullable Boolean never, Who receivers, @Nullable String lasts, @Nullable List<Object> records) {}

    /**
     * @param part   of an ability, by its path
     * @param again  it asks for the same status, so it only brings it to more units
     * @param when   empty for a skill that a player uses
     * @param onlyIf in words, without what the status itself says
     */
    private record Step(Ref status, String part, boolean adds, boolean again, List<Reach> reaches, Optional<Lasts> lasts, Optional<String> when,
                        List<String> onlyIf) {}

    private final Catalogue catalogue;
    private final Map<String, List<String>> wholes;
    private final Map<String, Map<String, String>> links;
    private final Set<String> toAnEmptyTile;
    private final Set<Ref> rules;
    private final List<Step> steps;

    BattleStatusReader(Export export, Catalogue catalogue) {
        this.catalogue = catalogue;
        wholes = export.links("abilityEffects").entrySet().stream()
                .flatMap(whole -> whole.getValue().values().stream().map(part -> Map.entry(part, whole.getKey())))
                .collect(groupingBy(Map.Entry::getKey, mapping(Map.Entry::getValue, toList())));
        toAnEmptyTile = toAnEmptyTile(export);
        links = export.links("battleEffects");
        rules = export.sql(RULES).query(String.class).stream().flatMap(path -> catalogue.listedAt(path).stream()).collect(toSet());
        export.bad().reportIfNone("rule of battle", rules.stream());
        steps = export.field("battleEffects", BattleEffects.class).entrySet().stream().sorted(Map.Entry.comparingByKey())
                .flatMap(part -> export.bad().leaveOutIfBad(part.getKey(), "statuses in a battle", () -> steps(part.getKey(), part.getValue()))
                        .stream()).flatMap(List::stream).toList();
        for (String word : List.of(ADDS, REMOVES)) {
            export.bad().reportIfNone("effect of a battle that is called " + word, steps.stream().filter(step -> step.adds == word.equals(ADDS)));
        }
    }

    /** The parts of abilities that take the unit to a Tile where nobody stands. */
    private static Set<String> toAnEmptyTile(Export export) {
        Map<String, Map<String, String>> named = export.links("abilityEffects");
        return export.field("abilityEffects", Whole.class).entrySet().stream().flatMap(whole -> IntStream.range(0, whole.getValue().parts.size())
                .filter(index -> whole.getValue().parts.get(index).teleportsToAnEmptyTile())
                .mapToObj(index -> named.getOrDefault(whole.getKey(), Map.of()).get("$.parts[" + index + "].key"))).filter(Objects::nonNull).collect(toSet());
    }

    private List<Step> steps(String part, BattleEffects does) {
        var found = new ArrayList<Step>();
        for (int group = 0; group < does.groups.size(); group++) {
            Group one = does.groups.get(group);
            for (int number = 0; number < one.effects.size(); number++) {
                Effect effect = one.effects.get(number);
                boolean happens = !Boolean.TRUE.equals(one.never) && !Boolean.TRUE.equals(effect.never);
                if (happens && (effect.kind.equals(ADDS) || effect.kind.equals(REMOVES))) {
                    found.addAll(steps(part, "$.groups[" + group + "].", one, number));
                }
            }
        }
        return found;
    }

    private List<Step> steps(String part, String place, Group group, int number) {
        Effect effect = group.effects.get(number);
        Map<String, String> named = links.getOrDefault(part, Map.of());
        return IntStream.range(0, Optional.ofNullable(effect.records).map(List::size).orElse(0)).boxed()
                .flatMap(index -> Stream.ofNullable(named.get(place + "effects[" + number + "].records[" + index + "].key")))
                .flatMap(path -> catalogue.at(path).stream().map(status -> step(part, place, group, effect, path, status))).toList();
    }

    private Step step(String part, String place, Group group, Effect effect, String path, Ref status) {
        List<Condition> asked = group.onlyIf == null ? List.of() : group.onlyIf.conditions;
        Map<String, String> named = links.get(part);
        Map<Boolean, List<Integer>> aboutIt = IntStream.range(0, asked.size()).boxed()
                .collect(partitioningBy(index -> path.equals(named.get(place + "onlyIf.conditions[" + index + "].status"))));
        return new Step(status, part, effect.kind.equals(ADDS),
                aboutIt.get(true).stream().anyMatch(index -> !Boolean.TRUE.equals(asked.get(index).not)), reaches(part, group.mainTarget, effect.receivers),
                Optional.ofNullable(effect.lasts).map(word -> Json.word(Lasts.values(), word)), Optional.ofNullable(group.event).map(Event::plain),
                aboutIt.get(false).stream().flatMap(index -> Stream.ofNullable(asked.get(index).plain)).toList());
    }

    private List<Reach> reaches(String part, @Nullable Who start, Who receivers) {
        List<Reach> reached = reaches(start, receivers);
        // Nobody stands on that Tile, so nobody has a side.
        return toAnEmptyTile.contains(part) && reached.equals(List.of(Reach.ALLIES_BESIDE_TARGET, Reach.ENEMIES_BESIDE_TARGET))
                ? List.of(Reach.BESIDE_NEW_TILE) : reached;
    }

    private static List<Reach> reaches(@Nullable Who start, Who receivers) {
        Reach from = start == null || start.code == null ? Reach.TARGET : STARTS_FROM.get(start.code);
        var known = new TreeMap<>(AROUND_THE_USER);
        known.putAll(AROUND_THE_START.getOrDefault(from, Map.of()));
        int code = Optional.ofNullable(receivers.code).orElse(0);
        if (code == 0 || (code & ~known.keySet().stream().mapToInt(Integer::intValue).sum()) != 0) {
            throw new IllegalStateException("has receivers that the site does not know: " + code);
        }
        return known.entrySet().stream().filter(one -> (code & one.getKey()) != 0).map(Map.Entry::getValue).distinct().toList();
    }

    Set<Ref> rulesOfBattle() {
        return rules;
    }

    /** Which ability brings which status, spreads it or takes it away from others. */
    List<Relation> relations() {
        var parts = new LinkedHashMap<Relation, List<Step>>();
        steps.forEach(step -> abilities(step.part).filter(ability -> step.adds || !isItsEnd(step, ability)).forEach(ability ->
                parts.computeIfAbsent(Relation.start(step.status, step.adds ? step.again ? Way.SPREADS : Way.GIVES : Way.TAKES_AWAY, ability)
                        .lasts(step.lasts).build(), _ -> new ArrayList<>()).add(step)));
        return parts.entrySet().stream().map(one -> one.getKey().toBuilder().reaches(reaches(one.getValue())).build()).toList();
    }

    /** The parts of an ability can reach different units: one when it attacks, and others when it defends. */
    private static List<Reach> reaches(List<Step> parts) {
        boolean attacks = parts.stream().anyMatch(step -> step.reaches.contains(Reach.TARGET));
        return parts.stream().flatMap(step -> step.reaches.stream()
                .map(reach -> attacks && reach == Reach.ENEMIES_BESIDE_IT && step.when.equals(Optional.of(WHEN_DEFENDING)) ? Reach.ENEMIES_BESIDE_DEFENDER
                        : reach)).distinct().toList();
    }

    /** The rules that end a status. Every unit has them, or the ability that brings the status does. */
    Map<Ref, List<End>> ends() {
        return steps.stream().filter(step -> !step.adds && step.when.isPresent()
                        && (abilities(step.part).findAny().isEmpty() || abilities(step.part).anyMatch(ability -> isItsEnd(step, ability))))
                .collect(groupingBy(Step::status, mapping(step -> new End(step.when.orElseThrow(), step.onlyIf, step.reaches.getFirst()),
                        collectingAndThen(toList(), ends -> ends.stream().distinct().toList()))));
    }

    /** Statuses that a rule brings which every unit has, and which has no page. */
    Set<Ref> byTheRules() {
        return steps.stream().filter(step -> step.adds && wholes.containsKey(step.part) && abilities(step.part).findAny().isEmpty())
                .map(Step::status).collect(toSet());
    }

    private boolean isItsEnd(Step step, Ref ability) {
        return rules.contains(ability) || steps.stream().anyMatch(other -> other.adds && !other.again && other.status.equals(step.status)
                && abilities(other.part).anyMatch(ability::equals));
    }

    Stream<String> partsOf(String ability) {
        return wholes.entrySet().stream().filter(part -> part.getValue().contains(ability)).map(Map.Entry::getKey).sorted();
    }

    boolean isAPart(String path) {
        return wholes.containsKey(path);
    }

    /** Those with this part. A part that belongs to none can be an ability itself. */
    Stream<Ref> abilities(String part) {
        List<Ref> found = wholes.getOrDefault(part, List.of()).stream().flatMap(whole -> catalogue.at(whole).stream()).toList();
        return found.isEmpty() ? catalogue.listedAt(part).stream() : found.stream();
    }
}
