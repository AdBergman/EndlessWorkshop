package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;

import ewshop.domain.quest.Task;
import ewshop.domain.quest.Task.Rung;
import ewshop.gamefile.Conditions.Condition;
import ewshop.gamefile.Effect.Amount;
import ewshop.gamefile.QuestFlow.Completion;
import ewshop.gamefile.QuestFlow.Parameter;
import ewshop.gamefile.QuestFlow.Version;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * A task with the versions that it stands for. Those that differ in one number are one task.
 *
 * @param task still without what depends on the others
 */
record JoinedTask(Task task, List<Integer> versions, List<Version> all) {
    private static final String TURNS = "NumberOfTurnToValidate";
    private static final Pattern LINK = Pattern.compile("<a=(\\w+)>");

    int weight() {
        return all.stream().mapToInt(Version::weight).max().orElseThrow();
    }

    /** What has to be done. */
    Optional<String> words() {
        return completion().flatMap(what -> Optional.ofNullable(what.sentence())).flatMap(sentence -> Optional.ofNullable(sentence.plain()));
    }

    JoinedTask with(JoinedTask other) {
        return new JoinedTask(task, Stream.of(versions, other.versions).flatMap(List::stream).toList(),
                Stream.of(all, other.all).flatMap(List::stream).toList());
    }

    JoinedTask as(Task other) {
        return new JoinedTask(other, versions, all);
    }

    /** "Have 800 Dust", "Have 1,000 Dust" and so on are one task. The higher number is for those who have the lower one already. */
    static List<JoinedTask> joinNumbers(Collection<JoinedTask> tasks) {
        var rows = new ArrayList<List<JoinedTask>>();
        for (JoinedTask task : tasks) {
            rows.stream().filter(row -> row.stream().allMatch(other -> numberThatDiffers(other, task).isPresent())).findFirst()
                    .ifPresentOrElse(row -> row.add(task), () -> rows.add(new ArrayList<>(List.of(task))));
        }
        return rows.stream().flatMap(row -> joinRow(row).stream()).toList();
    }

    private static List<JoinedTask> joinRow(List<JoinedTask> row) {
        if (row.size() == 1) {
            return row;
        }
        String field = numberThatDiffers(row.get(0), row.get(1)).orElseThrow();
        List<JoinedTask> rising = row.stream().sorted(comparing(one -> one.number(field))).toList();
        if (!rising.stream().skip(1).allMatch(JoinedTask::isForThoseWhoHaveMore)) {
            return row;
        }
        List<Rung> numbers = rising.stream().map(one -> new Rung(one.number(field), one.turns())).toList();
        JoinedTask joined = rising.stream().reduce(JoinedTask::with).orElseThrow();
        return List.of(joined.as(joined.task.toBuilder().numbers(numbers).build()));
    }

    /** The field of the one number in which two tasks differ. Empty also when one of them has a rule there, or for how long it has to hold. */
    private static Optional<String> numberThatDiffers(JoinedTask one, JoinedTask other) {
        Optional<Completion> here = one.completion().filter(completion -> completion.sentence() != null);
        Optional<Completion> there = other.completion().filter(completion -> completion.sentence() != null);
        if (here.isEmpty() || there.isEmpty() || !here.get().type().equals(there.get().type())
                || !one.withoutObjective().equals(other.withoutObjective())) {
            return Optional.empty();
        }
        List<Parameter> left = withoutTurns(here.get());
        List<Parameter> right = withoutTurns(there.get());
        if (!one.thingsInWords().equals(other.thingsInWords())
                || !left.stream().map(Parameter::withoutAmount).toList().equals(right.stream().map(Parameter::withoutAmount).toList())) {
            return Optional.empty();
        }
        List<@Nullable String> fields = IntStream.range(0, left.size())
                .filter(index -> !Objects.equals(left.get(index).amount(), right.get(index).amount()))
                .mapToObj(index -> left.get(index).field()).distinct().toList();
        String field = fields.size() == 1 ? fields.getFirst() : null;
        if (field == null || !one.hasWholeNumbers(field) || !other.hasWholeNumbers(field)) {
            return Optional.empty();
        }
        return Optional.of(field);
    }

    /** For the field, and for how long it has to hold where the sentence says that. */
    private boolean hasWholeNumbers(String field) {
        return areWhole(amounts(field)) && (!saysHowLong() || areWhole(amounts(TURNS)));
    }

    /** A rule such as "2 per City" has only words. */
    private static boolean areWhole(List<Amount> amounts) {
        return !amounts.isEmpty() && amounts.stream().map(Amount::value)
                .allMatch(value -> value != null && value.stripTrailingZeros().scale() <= 0);
    }

    /** How long it has to hold differs from number to number, or stands only with the highest one. */
    private static List<Parameter> withoutTurns(Completion completion) {
        return completion.sentence().parameters().stream()
                .filter(parameter -> !TURNS.equals(parameter.field()) && parameter.atRunTime() == null).toList();
    }

    private Optional<Completion> completion() {
        return all.getFirst().completion().stream().findFirst();
    }

    /** In "Buy 5 Titanium" the field stands twice: without an amount for what is bought, and with the number. */
    private List<Amount> amounts(String field) {
        return parameters(field).flatMap(parameter -> Stream.ofNullable(parameter.amount())).toList();
    }

    private Stream<Parameter> parameters(String field) {
        return completion().orElseThrow().sentence().parameters().stream().filter(parameter -> field.equals(parameter.field()));
    }

    /** The number of the field in the sentence. */
    private int number(String field) {
        return amounts(field).getFirst().value().intValueExact();
    }

    private boolean saysHowLong() {
        return parameters(TURNS).findAny().isPresent();
    }

    private Optional<Integer> turns() {
        return saysHowLong() ? Optional.of(number(TURNS)).filter(turns -> turns > 0) : Optional.empty();
    }

    /** It asks for something that is done already, or for a game that has gone on for a while. */
    private boolean isForThoseWhoHaveMore() {
        return all.stream().allMatch(version -> Conditions.of(version.onlyIf()).stream().anyMatch(not(Condition::absent)));
    }

    /** What the sentence links to. "Have 7 Works" and "Have 10 Forums" are two tasks, even if the game counts the same for both. */
    private List<String> thingsInWords() {
        return LINK.matcher(words().orElse("")).results().map(link -> link.group(1)).toList();
    }

    private Task withoutObjective() {
        return task.toBuilder().objective(null).build();
    }
}
