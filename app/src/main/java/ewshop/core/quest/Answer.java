package ewshop.core.quest;

import java.util.List;
import java.util.Optional;

/**
 * What the player can answer in a quest. A quest that asks nothing has one, without a word.
 *
 * @param word  on its button
 * @param tasks the game picks one of them. The way out, for when no other is possible, comes last
 * @param gives empty when it depends on the task; then each task says it
 */
public record Answer(Optional<String> word, List<Task> tasks, Optional<Outcomes> gives) {}
