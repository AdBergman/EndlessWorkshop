import type { Outcomes, QuestAnswerOption, QuestStop, QuestTask } from "@/game/questTypes";
import { sameOfAll } from "./words";

/** What several answers of a step have in common. It stands once, and the column of an answer has the rest. */
export interface Shared {
  task?: QuestTask;
  /** Absent: each answer has its own sentence for the task. */
  story?: QuestTask["story"];
  gives?: Outcomes;
  leadsTo?: QuestStop;
}

export function sharedOf(answers: QuestAnswerOption[]): Shared {
  if (answers.length < 2) return {};
  const tasks = answers.flatMap(({ tasks }) => tasks);
  const isOne = answers.every(({ tasks, gives }) => tasks.length === 1 && gives);
  const isSame = isOne && sameOfAll(tasks, (task) => JSON.stringify({ ...task, story: 0, leadsTo: 0, last: 0 }));
  const isSameStory = isSame && sameOfAll(tasks, ({ story }) => JSON.stringify([story]));
  const alike = answers.every(({ gives }) => gives && JSON.stringify(gives) === JSON.stringify(answers[0].gives));
  return {
    task: isSame ? tasks[0] : undefined,
    story: isSameStory ? tasks[0].story : undefined,
    gives: alike ? answers[0].gives : undefined,
    // Where there is nothing to do, each answer says what comes next.
    leadsTo: tasks.every(({ atOnce }) => !atOnce) && sameOfAll(tasks, ({ leadsTo }) => leadsTo?.quest.key) ? tasks[0].leadsTo : undefined,
  };
}
