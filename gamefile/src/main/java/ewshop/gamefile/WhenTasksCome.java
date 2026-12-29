package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.quest.Task;
import ewshop.domain.quest.Task.Instead;
import ewshop.gamefile.Conditions.Condition;
import ewshop.gamefile.QuestFlow.Version;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;

/** Of the tasks behind one answer the game draws one of those that are possible, by weight. Says of each when it comes, and which one is usual. */
final class WhenTasksCome {
    /** The conditions for a place that can be about the player instead: whom he plays, and how he stands with others. */
    private static final Set<String> ABOUT_THE_PLAYER = Set.of("relation", "empireAffinity", "empireFaction", "inTheGame", "partnership", "treaty",
            Condition.EARLIER_STEP);
    /** What the game asks of a place that it looks for on the map. */
    private static final Set<String> ABOUT_A_PLACE = Set.of("tile", "territory", "reachable", "fortress", "biome");
    /** These can be about a place, too, and also about an army. */
    private static final Set<String> BESIDE_A_PLACE = Set.of("distance", "same");
    private static final String NO_OTHER = "if no other objective is possible";
    /** The game gives such a small weight to a task that is only there when no other is possible. */
    private static final int WAY_OUT = 100;
    /** As many times as heavy as the next one is a task that comes most often. */
    private static final int MOST = 2;

    private WhenTasksCome() {}

    /** The likely ones first, and the way out at the end. */
    static List<JoinedTask> inOrder(List<JoinedTask> all) {
        List<JoinedTask> tasks = all.stream().sorted(comparing(JoinedTask::weight, Comparator.reverseOrder())).toList();
        return withTheUsualOne(tasks.stream().map(task -> task.as(whenItComes(task, tasks))).toList());
    }

    /** What the player has or did decides, and the game never has a choice. */
    static boolean areDecided(List<JoinedTask> tasks) {
        List<JoinedTask> drawn = drawnFrom(tasks);
        return drawn.size() > 1 && drawn.stream().allMatch(one -> drawn.stream().allMatch(other -> one == other || areNeverBoth(one, other)));
    }

    /** Two that never are possible at once are no rivals. */
    private static List<JoinedTask> withTheUsualOne(List<JoinedTask> tasks) {
        List<JoinedTask> drawn = drawnFrom(tasks);
        if (drawn.isEmpty()) {
            return tasks;
        }
        JoinedTask usual = drawn.getFirst();
        List<JoinedTask> rivals = drawn.stream().skip(1).filter(rival -> !areNeverBoth(usual, rival)).toList();
        boolean isUsual = !rivals.isEmpty() && rivals.stream().allMatch(rival -> usual.weight() >= MOST * rival.weight());
        return tasks.stream().map(task -> task == usual ? task.as(task.task().toBuilder().mostOften(isUsual).build()) : task).toList();
    }

    private static List<JoinedTask> drawnFrom(List<JoinedTask> tasks) {
        return tasks.stream().filter(task -> task.task().instead().isEmpty()).toList();
    }

    private static boolean areNeverBoth(JoinedTask one, JoinedTask other) {
        return drawn(one).stream().allMatch(here -> drawn(other).stream().allMatch(there -> aboutThePlayer(here).stream()
                .anyMatch(condition -> aboutThePlayer(there).stream().anyMatch(opposite -> Opposites.are(condition, opposite)))));
    }

    private static Task whenItComes(JoinedTask task, List<JoinedTask> all) {
        List<Version> likely = all.stream().flatMap(one -> one.all().stream())
                .filter(version -> version.weight() * WAY_OUT > all.getFirst().weight()).toList();
        boolean hasCondition = task.all().stream().noneMatch(version -> aboutThePlayer(version).isEmpty());
        boolean isWayOut = !likely.isEmpty() && task.all().stream().noneMatch(likely::contains) && (task.weight() == 0 || !hasCondition);
        boolean isAlone = all.size() == 1;
        List<String> when = anyOf(task, WhenTasksCome::aboutThePlayer, isAlone);
        return task.task().toBuilder()
                .when(when)
                .needs(when.isEmpty() ? anyOf(task, WhenTasksCome::withAName, isAlone) : List.of())
                .territory(task.words()
                        .flatMap(words -> TerritoryWords.of(words, task.all().stream().map(version -> Conditions.of(version.picks())).toList())))
                .instead(isWayOut ? insteadOf(task, likely) : Optional.empty())
                .build();
    }

    /** Any one of these is enough. A version without a condition can always come, and then the others say nothing. */
    private static List<String> anyOf(JoinedTask task, Function<Version, List<Condition>> conditions, boolean isAlone) {
        List<Version> drawn = isAlone ? task.all() : drawn(task);
        List<List<Condition>> each = drawn.stream().map(conditions).toList();
        if (each.stream().anyMatch(List::isEmpty)) {
            return List.of();
        }
        Stream<String> words = (task.task().numbers().isEmpty() ? each : List.of(forAnyNumber(each))).stream()
                .flatMap(some -> WhenInWords.allOf(some.stream().map(Condition::inPlainWords).toList()).stream()).distinct();
        return WhenInWords.anyOf(Stream.concat(words, drawn.size() < task.all().size() ? Stream.of(NO_OTHER) : Stream.empty()).toList());
    }

    /** Without weight it is only there for when nothing else is possible, and then it asks for less. */
    private static List<Version> drawn(JoinedTask task) {
        return task.weight() == 0 ? task.all() : task.all().stream().filter(version -> version.weight() > 0).toList();
    }

    /** Where one number ends the next one begins. So only who has too little for the lowest or too much for the highest gets none. */
    private static List<Condition> forAnyNumber(List<List<Condition>> rising) {
        return Stream.concat(rising.getFirst().stream().filter(not(Condition::isALimitAbove)),
                rising.getLast().stream().filter(Condition::isALimitAbove)).toList();
    }

    /** The way out comes only where all others are impossible, so what one of them needs besides says enough. */
    private static Optional<Instead> insteadOf(JoinedTask wayOut, List<Version> likely) {
        Set<String> alsoForTheWayOut = wayOut.all().stream().flatMap(WhenTasksCome::all).map(Condition::plain).collect(toSet());
        List<List<Condition>> needed = likely.stream()
                .map(version -> all(version).filter(condition -> !alsoForTheWayOut.contains(condition.plain())).toList()).toList();
        if (needed.stream().anyMatch(WhenTasksCome::isOnlyAPlace)) {
            return Optional.of(Instead.NO_PLACE);
        }
        boolean canBeSeen = needed.stream().allMatch(conditions -> !conditions.isEmpty() && conditions.stream().noneMatch(Condition::isAMark));
        return canBeSeen || wayOut.weight() == 0 ? Optional.of(Instead.OTHERWISE) : Optional.empty();
    }

    private static Stream<Condition> all(Version version) {
        return Stream.of(Conditions.of(version.onlyIf()), Conditions.of(version.picks())).flatMap(List::stream);
    }

    private static boolean isOnlyAPlace(List<Condition> conditions) {
        return conditions.stream().anyMatch(condition -> ABOUT_A_PLACE.contains(condition.type()))
                && conditions.stream().allMatch(condition -> ABOUT_A_PLACE.contains(condition.type()) || BESIDE_A_PLACE.contains(condition.type()));
    }

    private static List<Condition> aboutThePlayer(Version version) {
        return Stream.concat(Conditions.of(version.onlyIf()).stream(),
                Conditions.of(version.picks()).stream()
                        .filter(condition -> ABOUT_THE_PLAYER.contains(condition.type()) || condition.asksWhomThePlayerPlays()
                                || condition.countsWhatSomebodyHas())).toList();
    }

    /** Those that a player can look for himself. */
    private static List<Condition> withAName(Version version) {
        return all(version).filter(condition -> !condition.isBetweenTwoPicks()).toList();
    }
}
