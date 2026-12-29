package ewshop.domain.quest;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * What the player can answer in a quest. A quest that asks nothing has one, without a word.
 *
 * @param word    on its button
 * @param tasks   the game picks one of them. The way out, for when no other is possible, comes last
 * @param decided but there is nothing to pick: what the player has or did decides, and never are two of them possible at once
 * @param gives   empty when it depends on the task; then each task says it
 */
public record Answer(Optional<String> word, List<Task> tasks, boolean decided, Optional<Outcomes> gives) {

    /** Also what the game does not show. */
    public Stream<Outcome> everything() {
        return Stream.concat(gives.stream(), tasks.stream().flatMap(task -> task.gives().stream()))
                .flatMap(outcomes -> Stream.concat(outcomes.shown().stream(), outcomes.notShown().stream()));
    }

    /** A row says what counts. What the story says about it, and what the map needs for it, is for those who open the quest. */
    public Answer inARow() {
        return new Answer(word, tasks.stream().map(task -> task.toBuilder().story(Optional.empty()).needs(List.of()).build()).toList(), decided,
                gives);
    }
}
