package ewshop.gamefile;

import static java.util.stream.Collectors.joining;

import ewshop.domain.quest.Stop;
import ewshop.gamefile.Conditions.Condition;
import ewshop.gamefile.QuestFlow.Choice;
import ewshop.gamefile.QuestFlow.Tags;
import ewshop.gamefile.QuestFlow.Version;
import ewshop.gamefile.QuestFlows.Quest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * What a task asks about an earlier step. The game marks an empire when it answers a step or has done its task, and looks for the mark later.
 * The mark has no name, but the player knows what he did.
 */
final class EarlierSteps {
    private static final Logger LOG = LoggerFactory.getLogger(EarlierSteps.class);

    /** @param whenDone and not already with the answer */
    private record Marking(Quest quest, int answer, boolean whenDone) {}

    private final QuestFlows quests;
    private final Map<String, List<Marking>> markings = new HashMap<>();

    EarlierSteps(QuestFlows quests) {
        this.quests = quests;
        quests.reachable().forEach(quest -> quest.answers().forEach(answer -> {
            Tags tags = quest.flow().choices().get(answer).tags();
            if (tags != null) {
                tags.startOn().forEach(mark -> add(mark, new Marking(quest, answer, false)));
                tags.doneOn().forEach(mark -> add(mark, new Marking(quest, answer, true)));
            }
        }));
    }

    private void add(String mark, Marking marking) {
        markings.computeIfAbsent(mark, _ -> new ArrayList<>()).add(marking);
    }

    /** The versions of an answer that can come after what everybody did who is there. */
    List<Integer> versions(Quest quest, int answer) {
        List<Version> steps = quest.flow().choices().get(answer).steps();
        return quest.versions(answer).stream().filter(version -> {
            boolean canCome = marks(steps.get(version)).allMatch(condition -> canBe(!condition.absent(), condition.mark(), quest));
            if (!canCome) {
                LOG.info("Left out a task that never comes, number {} of {}: no road leads there without the mark that it rules out",
                        version + 1, quest.ref().key());
            }
            return canCome;
        }).toList();
    }

    private static Stream<Condition> marks(Version version) {
        return Conditions.of(version.picks()).stream().filter(Condition::isAMarkOfAnEmpire);
    }

    /**
     * A condition of the quest with the steps in it. Empty where it holds for everybody who is there: that goes without saying. No step leads to
     * an old copy, so there nothing can be said.
     */
    Stream<Condition> named(Condition condition, Quest quest, Function<String, Optional<Stop>> stops) {
        if (!condition.isAMarkOfAnEmpire() || !quest.reachable()) {
            return Stream.of(condition);
        }
        if (condition.absent() && isSetBy(quest, condition.mark())) {
            return Stream.of(condition.aboutAnEarlierStep("this quest did not come before"));
        }
        return canBe(condition.absent(), condition.mark(), quest)
                ? Stream.of(condition.aboutAnEarlierStep(words(condition, quest, stops))) : Stream.empty();
    }

    private boolean isSetBy(Quest quest, String mark) {
        return markings.getOrDefault(mark, List.of()).stream().anyMatch(marking -> marking.quest.equals(quest));
    }

    private boolean canBe(boolean marked, String mark, Quest quest) {
        return marked ? !markings.containsKey(mark) || !before(mark, quest).isEmpty() : canBeWithout(mark, quest, new HashSet<>());
    }

    /** What sets the mark on a way to the quest. If nothing does, what can set it beside the quest, and not only later. */
    private List<Marking> before(String mark, Quest quest) {
        List<Marking> all = markings.getOrDefault(mark, List.of());
        List<Marking> onTheWay = all.stream().filter(marking -> quests.leadsTo(marking.quest, quest)).toList();
        return onTheWay.isEmpty() ? all.stream().filter(marking -> !marking.quest.equals(quest) && !quests.leadsTo(quest, marking.quest)).toList()
                : onTheWay;
    }

    /** One of the ways to the quest never sets the mark. */
    private boolean canBeWithout(String mark, Quest quest, Set<Quest> seen) {
        List<Quest> before = quests.reachable()
                .filter(earlier -> quests.after(earlier).contains(quest) || quests.afterFailing(earlier).contains(quest)).toList();
        return before.isEmpty() || before.stream().filter(seen::add)
                .filter(earlier -> earlier.answers().anyMatch(answer -> leadsOnWithout(mark, earlier, answer, quest)))
                .anyMatch(earlier -> canBeWithout(mark, earlier, seen));
    }

    private boolean leadsOnWithout(String mark, Quest quest, int answer, Quest next) {
        List<Marking> set = markings.getOrDefault(mark, List.of());
        return !set.contains(new Marking(quest, answer, false)) && (quests.afterFailing(quest, answer).anyMatch(next::equals)
                || !set.contains(new Marking(quest, answer, true)) && quests.after(quest, answer).anyMatch(next::equals));
    }

    /** Several can have set the mark. Each of them has to have words: with one of them alone, the others would seem not to count. */
    private String words(Condition condition, Quest quest, Function<String, Optional<Stop>> stops) {
        List<Optional<String>> all = before(condition.mark(), quest).stream().map(marking -> words(marking, condition, quest, stops))
                .distinct().toList();
        if (all.isEmpty() || all.stream().anyMatch(Optional::isEmpty)) {
            return WhenInWords.UNEXPLAINED;
        }
        return all.stream().flatMap(Optional::stream).collect(joining(condition.absent() ? " and " : " or "));
    }

    private Optional<String> words(Marking marking, Condition condition, Quest quest, Function<String, Optional<Stop>> stops) {
        Optional<String> step = stops.apply(marking.quest.path()).flatMap(Stop::place)
                .map(place -> "chapter " + place.chapter() + ", step " + place.step());
        Optional<String> word = wordOf(marking.quest, marking.answer).map(name -> "“" + name + "”"
                + (isAlsoElsewhere(name, condition.mark(), quest) ? step.map(" in "::concat).orElse("") : ""));
        if (marking.whenDone) {
            return word.or(() -> step).map(what -> "you " + (condition.absent() ? "did not complete" : "completed") + " the objective of " + what);
        }
        return word.map(what -> "you " + (condition.absent() ? "did not choose " : "chose ") + what)
                .or(() -> step.map(what -> "you " + (condition.absent() ? "did not have" : "had") + " the objective of " + what));
    }

    /** Who fails can get the task of his answer again as a quest of its own, without a button. */
    private Optional<String> wordOf(Quest quest, int answer) {
        Choice choice = quest.flow().choices().get(answer);
        return quests.words(quest.path(), answer)
                .or(() -> quests.reachable().flatMap(other -> quests.words(other.path(), choice.choice()).stream()).findFirst());
    }

    /** On the way to the quest there is another answer with the same word, and it does not set the mark. */
    private boolean isAlsoElsewhere(String word, String mark, Quest quest) {
        List<Marking> all = markings.getOrDefault(mark, List.of());
        return quests.reachable().filter(earlier -> earlier.answers()
                        .filter(answer -> quests.words(earlier.path(), answer).filter(word::equals).isPresent())
                        .anyMatch(answer -> all.stream().noneMatch(set -> set.quest.equals(earlier) && set.answer == answer)))
                .anyMatch(earlier -> quests.leadsTo(earlier, quest));
    }
}
