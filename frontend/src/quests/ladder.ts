import { createContext, use } from "react";
import type { QuestAnswerOption, QuestTask } from "@/game/questTypes";

/** The task that says what several numbers mean, once a page: the first that has them. Absent: every one says it. */
export const Explains = createContext<QuestTask | undefined>(undefined);

export function useExplains(): (task: QuestTask) => boolean {
  const first = use(Explains);
  return (task) => !first || first.numbers === task.numbers;
}

export const firstWithNumbers = (answers: QuestAnswerOption[]) =>
  answers.flatMap(({ tasks }) => tasks).find(({ numbers }) => numbers.length > 0);
