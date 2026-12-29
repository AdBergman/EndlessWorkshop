import type { Outcome, Outcomes, QuestAnswerOption, QuestTask } from "@/game/questTypes";
import { caseInWords, endInWords, taskInWords } from "./tasks";
import { inOneWord, isLoss } from "./words";

interface Given extends Outcomes {
  /** The tasks that bring it. */
  tasks: QuestTask[];
}

/** One thing that an answer brings, as its row says it. */
export interface Reward {
  outcome: Outcome;
  /** What has to hold, before it: "If Garin is not researched". */
  when?: string;
  /** It happens as well, and the game does not show it. */
  isHidden?: boolean;
  /** Everybody gets it but those who have one of these tasks. */
  notWith?: QuestTask[];
}

/** Tasks that bring the same, and what that is. */
export interface Line {
  tasks: QuestTask[];
  /** What the player has or did decides between all tasks of the answer. */
  decided?: true;
  /** What the game shows, and every loss: nobody should learn of one only afterwards. */
  gives: Reward[];
  hidden: Reward[];
  /** When the story ends with them: "If the game has less than 3 major empires". Empty: always. */
  ends?: string;
}

/** What an answer brings, for each task if it depends on that. */
export const givesOf = ({ gives, tasks }: QuestAnswerOption): Given[] =>
  gives || tasks.length === 0
    ? [{ ...nothing, ...gives, tasks }]
    : tasks.map((task) => ({ ...nothing, ...task.gives, tasks: [task] }));

const nothing: Outcomes = { shown: [], notShown: [] };

/** The same for two that bring the same. Whether the game shows it is no difference in what one gets. */
export const sameFor = ({ shown, notShown }: Outcomes) => [...shown, ...notShown].map(inOneWord).sort().join();

type Variant = Pick<Line, "tasks" | "decided" | "gives" | "hidden">;

/** What each task of an answer brings, with a hidden loss among what the game shows. */
const variantsOf = (answer: QuestAnswerOption): Variant[] =>
  givesOf(answer).map(({ tasks, shown, notShown }) => ({
    tasks,
    decided: answer.decided,
    gives: [...shown.map((outcome) => ({ outcome })), ...notShown.filter(isLoss).map((outcome) => ({ outcome, isHidden: true }))],
    hidden: notShown.filter((outcome) => !isLoss(outcome)).map((outcome) => ({ outcome })),
  }));

/** Those that bring the same are one. A way out only where nothing else comes: before another task its "otherwise" would be wrong. */
function joined(variants: Variant[]): Variant[] {
  const by = (key: (variant: Variant) => string) =>
    Object.values(Object.groupBy(variants, key)).map((alike = []) => ({ ...alike[0], tasks: alike.flatMap(({ tasks }) => tasks) }));
  const gives = ({ gives, hidden }: Variant) => [...gives, ...hidden].map(({ outcome }) => inOneWord(outcome)).sort().join();
  const lines = by(gives);
  return lines.length === 1 ? lines : by((variant) => `${variant.tasks[0]?.instead} ${gives(variant)}`);
}

/** What is left of some rewards without others. One that comes twice is only taken away as often as it stands there. */
export function without(rewards: Reward[], taken: Reward[] = []): Reward[] {
  const left = taken.map(({ outcome }) => inOneWord(outcome));
  return rewards.filter(({ outcome }) => {
    const place = left.indexOf(inOneWord(outcome));
    if (place >= 0) left.splice(place, 1);
    return place < 0;
  });
}

/** What all of them have. */
const inAll = ([first = [], ...others]: Reward[][]) => others.reduce((alike, other) => without(alike, without(alike, other)), first);

/** One line for each task that asks for something else. Where two have the same words, each reward says when it comes. */
function linesOfVariants(variants: Variant[]): Line[] {
  const byWords = Object.groupBy(joined(variants), ({ tasks }) => unlike(tasks).map(taskInWords).join());
  return Object.values(byWords).map((twins = []) => {
    const tasks = twins.flatMap((twin) => twin.tasks);
    const cases = twins.map((twin) => twin.tasks.map(caseInWords).at(0));
    const tells = new Set(cases).size === twins.length;
    const bring = (part: "gives" | "hidden") => {
      const always = inAll(twins.map((twin) => twin[part]));
      const besides = twins.flatMap((twin, index) =>
        without(twin[part], always).map((reward) => ({ ...reward, when: (tells && cases[index]) || "Sometimes" })),
      );
      return [...always, ...besides];
    };
    return { tasks, decided: twins[0].decided, gives: bring("gives"), hidden: bring("hidden"), ends: endInWords(tasks) };
  });
}

/** Without those that ask for the same in the same words. */
export const unlike = (tasks: QuestTask[]) => [...new Map(tasks.map((task) => [taskInWords(task), task])).values()];

/** What the row of an answer says, one line for each task that brings something else. */
export const linesOf = (answer: QuestAnswerOption): Line[] => linesOfVariants(variantsOf(answer));

/** What all answers of a step bring alike, whatever the task is, and the lines of each answer with what it brings besides. */
export function rowsOf(answers: QuestAnswerOption[]): { always: Pick<Line, "gives" | "hidden">; rows: Line[][] } {
  const variants = answers.map(variantsOf);
  // With only one there is nothing to compare it with, and it stands in its row.
  const always =
    answers.length > 1 ? { gives: inAll(variants.flat().map(({ gives }) => gives)), hidden: hiddenForMost(variants) } : { gives: [], hidden: [] };
  const besides = variants.map((ofAnswer) =>
    ofAnswer.map((one) => ({ ...one, gives: without(one.gives, always.gives), hidden: without(one.hidden, always.hidden) })),
  );
  return { always, rows: besides.map(linesOfVariants) };
}

/** One of the rows says something of its own, and needs the column of the rewards for it. */
export const hasOwn = (rows: Pick<Line, "gives" | "hidden" | "ends">[][]) =>
  rows.flat().some((line) => !bringsNothing(line) || line.ends !== undefined);

/** What the game hides stands once, also where one of the tasks does not bring it. */
function hiddenForMost(variants: Variant[][]): Reward[] {
  const isIn = ({ hidden }: Variant, reward: Reward) => without([reward], hidden).length === 0;
  const all = [...new Map(variants.flat().flatMap(({ hidden }) => hidden.map((reward) => [inOneWord(reward.outcome), reward]))).values()];
  return all
    .filter((reward) => variants.every((ofAnswer) => ofAnswer.some((one) => isIn(one, reward))))
    .map((reward) => ({ ...reward, notWith: variants.flat().filter((one) => !isIn(one, reward)).flatMap(({ tasks }) => unlike(tasks)) }));
}

/**
 * What does something at once says only what, where and for how long, without its name. What a new District does comes only when it is built, so
 * that says its name.
 */
export function inShort({ outcome, ...reward }: Reward): Reward {
  const { sort, does } = outcome;
  if (sort === "unlock") return { ...reward, outcome: { ...outcome, does: [], text: undefined, moreLines: undefined } };
  const isEffect = (sort === "status" || sort === "trait") && does.length > 0;
  return { ...reward, outcome: isEffect ? { ...outcome, things: [], names: [], opens: [] } : outcome };
}

/** Nobody should find a loss after the answer. */
export const lossesFirst = (rewards: Reward[]) => rewards.toSorted((a, b) => Number(isLoss(b.outcome)) - Number(isLoss(a.outcome)));

export const bringsNothing = ({ gives, hidden }: Pick<Line, "gives" | "hidden">) => gives.length + hidden.length === 0;
