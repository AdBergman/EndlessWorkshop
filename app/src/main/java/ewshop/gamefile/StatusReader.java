package ewshop.gamefile;

import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.Status;
import ewshop.domain.codex.Status.On;
import ewshop.gamefile.Catalogue.Entry;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/** Reads on whom a status stands and how it ends. */
final class StatusReader {
    /**
     * Whoever has the other one gets nothing from this one. For a status outside of a battle the same field names a weaker one, so it does not
     * mean this there.
     */
    private static final String KEPT_OFF = """
            SELECT from_path AS status, to_path AS by FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '/InhibitedByStatus/%'
            ORDER BY id
            """;

    /** Rules of the game that bring a status by themselves: what other empires think of one, and how a game or a Monsoon begins. */
    private static final String SET_BY_THE_GAME = """
            SELECT DISTINCT to_path FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND from_category IN
                ('PublicOpinionEffectEventDefinition', 'FactionTrait_Common', 'EmpireReadinessDefinition', 'MonsoonThemeDefinitions')
            """;

    private static final String FROM_MONSOONS = """
            SELECT DISTINCT to_path FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND from_category = 'MonsoonThemeDefinitions' AND json_pointer LIKE '/MinorEmpireArmyStatus/%'
            """;

    private static final Map<String, On> RECEIVERS = Map.ofEntries(Map.entry("Army", On.ARMY), Map.entry("DiplomaticAmbassy", On.PUBLIC_OPINION),
            Map.entry("Hero", On.HERO), Map.entry("HeroUnit", On.HERO), Map.entry("MajorEmpire", On.EMPIRE), Map.entry("Observatory", On.OBSERVATORY),
            Map.entry("PartnerDen", On.HAVEN), Map.entry("Population", On.POPULATION), Map.entry("Settlement", On.SETTLEMENT),
            Map.entry("Territory", On.TERRITORY), Map.entry("Unit", On.UNIT));
    private static final Map<String, Boolean> POLARITIES = Map.of("Bonus", true, "Malus", false);

    /** The last one is for a status whose end depends on something else. */
    private static final Map<String, Boolean> IS_FOR_GOOD = Map.of("permanent", true, "finite", false, "none", false);

    /** The game's own folders for what only exists in a battle. */
    private static final Set<String> IN_BATTLE = Set.of("UnitStatusDefinition_Battle", "UnitStatusDefinition_Battle_AuraDealt",
            "UnitStatusDefinition_DamagedDebuff");

    private record Duration(String mode, @Nullable Integer turns) {}

    private record Polarity(String polarity) {}

    private record Scope(String receiver) {}

    private record KeptOff(String status, String by) {}

    private final Catalogue catalogue;
    private final BadRecords bad;
    private final BattleStatusReader battle;
    private final Map<String, Duration> durations;
    private final Map<String, Polarity> polarities;
    private final Map<String, Scope> scopes;
    private final Map<String, List<String>> keptOff;
    private final Set<String> setByTheGame;
    private final Set<String> fromMonsoons;

    StatusReader(Export export, Catalogue catalogue, BattleStatusReader battle) {
        this.catalogue = catalogue;
        this.battle = battle;
        bad = export.bad();
        durations = export.field("statusDuration", Duration.class);
        polarities = export.field("statusPolarity", Polarity.class);
        scopes = export.field("statusScope", Scope.class);
        keptOff = export.sql(KEPT_OFF).query(KeptOff.class).stream().collect(groupingBy(KeptOff::status, mapping(KeptOff::by, toList())));
        bad.reportIfNone("status that keeps another one off", keptOff.values().stream());
        setByTheGame = Set.copyOf(export.sql(SET_BY_THE_GAME).query(String.class).list());
        bad.reportIfNone("status that the game sets by itself", setByTheGame.stream());
        fromMonsoons = Set.copyOf(export.sql(FROM_MONSOONS).query(String.class).list());
        bad.reportIfNone("status from a Monsoon", fromMonsoons.stream());
        bad.reportIfNone("status of a battle", scopes.keySet().stream().filter(StatusReader::isInBattle));
    }

    Map<Ref, Status> read() {
        Map<Ref, List<Status.End>> ends = battle.ends();
        Set<Ref> byTheRules = battle.byTheRules();
        return catalogue.all().stream().filter(entry -> entry.ref().kind() == Kind.STATUS)
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "status", () -> status(entry, Optional.ofNullable(ends.get(entry.ref())),
                        setByTheGame.contains(entry.path()) || byTheRules.contains(entry.ref()))).stream()
                        .map(status -> Map.entry(entry.ref(), status))).collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    private Status status(Entry entry, Optional<List<Status.End>> ends, boolean setByTheGame) {
        Duration duration = durations.get(entry.path());
        boolean inBattle = isInBattle(entry.path());
        List<String> others = inBattle ? keptOff.getOrDefault(entry.path(), List.of()).stream().distinct().toList() : List.of();
        return new Status(Json.word(RECEIVERS, scopes.get(entry.path()).receiver), inBattle, isGood(entry.path()),
                Optional.ofNullable(duration.turns), Json.word(IS_FOR_GOOD, duration.mode), ends, setByTheGame, fromMonsoons.contains(entry.path()),
                named(entry, others.stream().filter(other -> isGood(other) == isGood(entry.path())).toList()),
                named(entry, others.stream().filter(other -> isGood(other) != isGood(entry.path())).toList()));
    }

    private static boolean isInBattle(String path) {
        return IN_BATTLE.contains(path.substring(0, path.indexOf('/')));
    }

    private boolean isGood(String path) {
        return Json.word(POLARITIES, polarities.get(path).polarity);
    }

    /** Without itself: the file names a status that nobody can have twice in its own list. */
    private Optional<List<Ref>> named(Entry entry, List<String> others) {
        return others.stream().flatMap(other -> catalogue.at(other).stream()).filter(other -> !other.equals(entry.ref()))
                .collect(collectingAndThen(toList(), found -> Optional.of(found).filter(not(List::isEmpty))));
    }
}
