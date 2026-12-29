import type { QuestAnswerOption, QuestTask } from "@/game/questTypes";
import type { Text } from "@/game/types";
import { anyOf, textInWords } from "@/game/words";
import { capitalized } from "@/parts/capitalized";
import { decidedBy, numberOf } from "./words";

export interface TaskGroup {
  /** What stands over them: how or when the game picks one of them. Absent: there is only this one. */
  says?: string;
  /** One word before the only task. */
  word?: string;
  tasks: QuestTask[];
}

/** The tasks of an answer in the order of the page: those that the game picks from, and last the way out. Each has its condition below it. */
export function groupsOf({ tasks, decided }: Pick<QuestAnswerOption, "tasks" | "decided">): TaskGroup[] {
  const usual = tasks.filter(({ instead }) => !instead);
  const noPlace = tasks.filter(({ instead }) => instead === "noPlace");
  const otherwise = tasks.filter(({ instead }) => instead === "otherwise");
  // "Otherwise" needs a condition above it.
  const isOpen = usual.some(({ when }) => when.length > 0);
  const without = isOpen ? "Otherwise" : noOther;
  const groups: TaskGroup[] = [
    ...(decided
      ? usual.map((task) => ({ tasks: [task] }))
      : [{ says: usual.length > 1 ? `The game picks one of these ${usual.length} when the quest begins:` : undefined, tasks: usual }]),
    { says: "If the map has no place for it:", tasks: noPlace },
    otherwise.length > 1
      ? { says: `${without}${isOpen ? "" : ","} the game picks one of these ${otherwise.length}:`, tasks: otherwise }
      : { word: `${without}:`, tasks: otherwise },
  ];
  return groups.filter((group) => group.tasks.length > 0);
}

/** Those that have no condition below them, beside others that have one. What such a task needs on the map is long and seldom asked. */
export function withoutCondition({ tasks }: Pick<QuestAnswerOption, "tasks">): QuestTask[] {
  const usual = tasks.filter(({ instead, atOnce }) => !instead && !atOnce);
  return usual.some(({ when }) => when.length > 0) ? usual.filter(({ when }) => when.length === 0) : [];
}

/** The game's word where the price of the task knows the number. */
const some = /\bsome\b/;

/** What has to be done. The game writes "Bring some Titanium", and the price of the task says how much that is: "Bring 10 to 35 Titanium". */
export function objectiveIn({ objective, price }: QuestTask, era?: number): Text | null {
  const amounts = price.flatMap(({ amount }) => (amount ? numberOf(amount, era) : []));
  return objective && objective.map((piece) => ({ ...piece, text: piece.text?.replace(new RegExp(some, "g"), (word) => amounts.shift() ?? word) }));
}

/** The same with the name of the action in it as a link. */
export function objectiveOf(task: QuestTask, era?: number): Text | null {
  const { action } = task;
  const objective = objectiveIn(task, era);
  if (!objective || !action) return objective;
  return objective.flatMap((piece) => {
    const [before, ...after] = piece.link ? [] : (piece.text ?? "").split(action.name);
    if (after.length === 0) return piece;
    return [before, action.name, after.join(action.name)]
      .filter(Boolean)
      .map((text) => (text === action.name ? { ...piece, text, link: action } : { ...piece, text }));
  });
}

export const taskInWords = (task: QuestTask) => textInWords(objectiveIn(task) ?? []);

/** What tells a task from others with the same words: when it comes. Undefined where the file does not say it. */
export function caseInWords({ when, instead }: QuestTask): string | undefined {
  if (when.length > 0) return instead === "otherwise" ? `Otherwise, ${anyOf(when)}` : capitalized(anyOf(when));
  if (instead === "noPlace") return "If the map has no place for the other objective";
  return instead === "otherwise" ? noOther : undefined;
}

const noOther = "If the game cannot give that one";

/** What stands instead of an objective where there is nothing to do. */
export const atOnceInWords = (isAnswer: boolean) => (isAnswer ? "No objective: the choice decides at once." : "No objective: goes on by itself.");

const dependsOnTheGame = "or another objective, depending on your game";

/** The same as below, without what the game asks for before it picks that one. */
export function otherTasksInShort(tasks: QuestTask[], decided: true | undefined, explains: boolean, era?: number): string {
  const hasOther = tasks.some((task) => taskInWords(task) !== taskInWords(tasks[0]));
  if (!hasOther || tasks.every(({ when }) => when.length === 0)) return otherTasksInWords(tasks, decided, explains, era);
  return [priceInWords(tasks[0], era), upToInWords(tasks[0], explains), dependsOnTheGame].filter(Boolean).join(", ");
}

/**
 * What a row says behind the first objective: "up to 2,000, rises with your Fortification", "only with a door, otherwise another
 * objective", "most likely, or another objective, the game decides". Tasks with the same words and the same rewards are one for the player.
 */
export function otherTasksInWords(tasks: QuestTask[], decided: true | undefined, explains: boolean, era?: number): string {
  const [first] = tasks;
  const { twins = [], others = [] } = Object.groupBy(tasks, (task) => (taskInWords(task) === taskInWords(first) ? "twins" : "others"));
  // Where two have the same words and no other is beside them, their rewards say when they come.
  const when = (others.length > 0 || twins.length === 1) && onlyIfInWords(...twins);
  const other = others.length > 0 ? [oftenInWords(first), otherwiseInWords(tasks, others, decided)] : [];
  return [priceInWords(first, era), upToInWords(first, explains), when, ...other].filter(Boolean).join(", ");
}

function otherwiseInWords(tasks: QuestTask[], others: QuestTask[], decided?: true): string {
  if (others[0].instead === "noPlace") return "or another objective if the map has no place for it";
  if (decided || others[0].instead) return "otherwise another objective";
  return tasks.some(({ when }) => when.length > 0) ? dependsOnTheGame : "or another objective, the game decides";
}

/** The word before a task that is not the first one. "No objective: goes on by itself." is a sentence. */
export const beforeInWords = ({ instead, atOnce }: QuestTask) =>
  instead ? { noPlace: "or if the map has no place for it", otherwise: "otherwise" }[instead] : !atOnce && "or";

/** Those after which it has to be said that the game draws one: the last of those that it draws from. */
export function lastDrawn(tasks: QuestTask[], decided?: true): QuestTask[] {
  const { usual = [], otherwise = [] } = Object.groupBy(tasks, ({ instead }) => instead ?? "usual");
  return [decided ? [] : usual, otherwise].filter((drawn) => drawn.length > 1).map((drawn) => drawn[drawn.length - 1]);
}

/** When one of these comes. False where one of them can always come. Without a task it stands behind a whole sentence. */
export function onlyIfInWords(...tasks: QuestTask[]): string | false {
  const all = new Set(tasks.flatMap(({ when }) => when));
  return tasks.every(({ when }) => when.length > 0) && `${tasks[0].atOnce ? "Only" : "only"} ${anyOf([...all])}`;
}

/** "amount by Era", behind an objective that asks for "10 to 35 Titanium". */
export function priceInWords({ objective, price }: QuestTask, era?: number): string | undefined {
  const [decided] = price.flatMap(({ amount }) => (amount && decidedBy(amount, era)) ?? []);
  return objective?.some(({ text }) => text && some.test(text)) ? decided && `amount ${decided}` : undefined;
}

/** "up to 2,000, rises with your Fortification", for those who have more. */
export function upToInWords(task: QuestTask, explains: boolean): string | undefined {
  const highest = task.numbers.at(-1);
  const percent = /\d%/.test(taskInWords(task)) ? "%" : "";
  return highest && `up to ${highest.number.toLocaleString("en")}${percent}${explains ? `, rises with your ${countedIn(task)}` : ""}`;
}

/** What the number of a task counts: "Fortification" of "Have at least 800 Fortification on your City for 1 turn". */
export const countedIn = (task: QuestTask) => /[\d,]+ +(.+?)(?: on your| in Empire| for \d|\.?$)/.exec(taskInWords(task))?.[1] ?? "progress";

export const oftenInWords = ({ mostOften, when }: QuestTask) => mostOften && (when.length > 0 ? "then most likely" : "most likely");

/** When the story ends with one of these tasks: "If the game has less than 3 major empires". Empty: always. Undefined: never. */
export function endInWords(tasks: QuestTask[]): string | undefined {
  const ends = tasks.filter(({ last }) => last);
  if (ends.length === 0) return undefined;
  if (ends.length === tasks.length) return "";
  if (ends[0].instead === "noPlace" && tasks.some(({ territory }) => territory)) return "If there is no such Territory";
  return caseInWords(ends[0]) ?? "Sometimes";
}

/** "800 / 1,000 / 1,500", for a task with a higher number for those who have more. How long one has to hold stands there where that differs. */
export const ladderInWords = ({ numbers }: QuestTask) =>
  numbers
    .map(({ number, turns = 0 }) => `${number.toLocaleString("en")}${turns === (numbers[0].turns ?? 0) ? "" : ` (for ${turns} ${turns === 1 ? "turn" : "turns"})`}`)
    .join(" / ");
