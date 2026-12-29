package ewshop.atelier;

import ewshop.atelier.QuestFlow.Tags;
import ewshop.atelier.QuestFlow.Version;
import ewshop.atelier.QuestFlows.Quest;
import ewshop.core.quest.Place;
import ewshop.core.quest.Stop;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;

/**
 * What a task asks about an earlier step. The game marks an empire when it answers a step or has done its task, and looks for the mark later.
 * The mark has no name, but the player knows what he did.
 */
final class EarlierSteps {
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

    /** The version with the step in its conditions, where one step alone can have set the mark. */
    Version named(Version version, Quest quest, Function<String, Optional<Stop>> stops) {
        return version.picks() == null ? version : version.withPicks(version.picks().map(condition ->
                condition.isAMarkOfAnEmpire() ? words(condition.records().getFirst(), condition.absent(), quest, stops)
                        .map(condition::aboutAnEarlierStep).orElse(condition) : condition));
    }

    private Optional<String> words(String mark, boolean absent, Quest quest, Function<String, Optional<Stop>> stops) {
        List<Marking> before = markings.getOrDefault(mark, List.of()).stream().filter(marking -> quests.leadsTo(marking.quest, quest)).toList();
        List<Marking> rightBefore = before.stream().filter(marking -> quests.isRightBefore(marking.quest, quest)).toList();
        List<Marking> possible = rightBefore.isEmpty() ? before : rightBefore;
        return possible.size() != 1 ? Optional.empty() : stops.apply(possible.getFirst().quest.path()).flatMap(Stop::place)
                .flatMap(place -> words(possible.getFirst(), quest, place, absent));
    }

    private Optional<String> words(Marking marking, Quest quest, Place place, boolean absent) {
        String step = "chapter " + place.chapter() + ", step " + place.step();
        Optional<String> answer = quests.words(marking.quest.path(), marking.answer)
                .map(word -> "“" + word + "”" + (isOnlyOnce(word, quest) ? "" : " in " + step));
        return marking.whenDone ? Optional.of((absent ? "you did not do the task of " : "you did the task of ") + answer.orElse(step))
                : answer.map((absent ? "you did not choose " : "you chose ")::concat);
    }

    /** No other step on the way to this one has the same word on a button. */
    private boolean isOnlyOnce(String word, Quest quest) {
        return quests.reachable()
                .filter(earlier -> earlier.answers().anyMatch(answer -> quests.words(earlier.path(), answer).filter(word::equals).isPresent()))
                .filter(earlier -> quests.leadsTo(earlier, quest)).count() == 1;
    }
}
