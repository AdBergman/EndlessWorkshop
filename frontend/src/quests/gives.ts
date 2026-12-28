import type { Outcome, Outcomes, QuestAnswerOption, QuestTask } from "@/game/questTypes";
import { taskInWords } from "./tasks";
import { inOneWord } from "./words";

export interface Given extends Outcomes {
  /** The tasks that bring it, where it depends on them. */
  tasks?: QuestTask[];
}

/** What an answer brings, for each task if it depends on that. */
export const givesOf = ({ gives, tasks }: QuestAnswerOption): Given[] =>
  gives ? [gives] : tasks.map((task) => ({ ...(task.gives ?? { shown: [], notShown: [] }), tasks: [task] }));

/** The same for two that bring the same. Whether the game shows it is no difference in what one gets. */
export const sameFor = ({ shown, notShown }: Outcomes) => [...shown, ...notShown].map(inOneWord).sort().join();

/** The same without those that bring the same. */
export function variantsOf(answer: QuestAnswerOption): Given[] {
  return Object.values(Object.groupBy(givesOf(answer), sameFor)).map((alike = []) => ({ ...alike[0], tasks: unlike(alike.flatMap(({ tasks }) => tasks ?? [])) }));
}

/** Without those that ask for the same in the same words. */
const unlike = (tasks: QuestTask[]) => [...new Map(tasks.map((task) => [taskInWords(task), task])).values()];

/** What is left of some outcomes without others. One that comes twice is only taken away as often as it stands there. */
function without(outcomes: Outcome[], taken: Outcome[]): Outcome[] {
  const left = taken.map(inOneWord);
  return outcomes.filter((outcome) => {
    const place = left.indexOf(inOneWord(outcome));
    if (place >= 0) left.splice(place, 1);
    return place < 0;
  });
}

/** What all answers of a step bring alike, whatever the task is, and what each of them brings besides. */
export function alikeInAll(answers: QuestAnswerOption[]): { always: Outcomes; besides: Given[][] } {
  const variants = answers.map(variantsOf);
  const [first, ...others] = variants.flat();
  const inAll = (part: keyof Outcomes) =>
    // With only one there is nothing to compare it with, and it stands in its row.
    others.length === 0 ? [] : others.reduce((alike, other) => without(alike, without(alike, other[part])), first[part]);
  const always = { shown: inAll("shown"), notShown: inAll("notShown") };
  return {
    always,
    besides: variants.map((ofAnswer) =>
      ofAnswer.map(({ shown, notShown, tasks }) => ({ shown: without(shown, always.shown), notShown: without(notShown, always.notShown), tasks })),
    ),
  };
}

export const isEmpty = ({ shown, notShown }: Outcomes) => shown.length + notShown.length === 0;
