package ewshop.domain.quest;

import java.util.List;

/**
 * What is said around a task.
 *
 * @param answer in the quest, counted from 0
 * @param tasks  of this answer, counted from 0. One task can have several talks, of which one is heard
 * @param before when it is given
 * @param after  when it is done
 */
public record Talk(int answer, List<Integer> tasks, List<Page> before, List<Page> after) {}
