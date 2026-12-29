import type { QuestAnswerOption, QuestTask } from "@/game/questTypes";
import type { Text } from "@/game/types";
import { anyOf, textInWords } from "@/game/words";

interface TaskGroup {
  /** What stands over them: how or when the game picks one of them. Absent: there is only this one. */
  says?: string;
  /** One word before the only task. */
  word?: string;
  /** When it is this one, where that decides which one comes. */
  onlyIf?: string;
  tasks: QuestTask[];
}

/**
 * The tasks of an answer in the order of the page: those that the game picks from, and last the way out. Where the way out
 * is for all whom the condition of the others does not fit, or where nothing is drawn, that condition stands open, because it decides which one
 * comes.
 */
export function groupsOf({ tasks, decided }: Pick<QuestAnswerOption, "tasks" | "decided">): TaskGroup[] {
  const usual = tasks.filter(({ instead }) => !instead);
  const noPlace = tasks.filter(({ instead }) => instead === "noPlace");
  const otherwise = tasks.filter(({ instead }) => instead === "otherwise");
  // "Otherwise" needs a condition above it.
  const isOpen = usual.some(({ onlyIf }) => onlyIf.length > 0);
  const without = isOpen ? "Otherwise" : noOther;
  const groups: TaskGroup[] = [
    ...(decided || otherwise.length > 0
      ? usual.map((task) => ({ onlyIf: task.onlyIf.length > 0 ? anyOf(task.onlyIf) : undefined, tasks: [task] }))
      : [{ says: usual.length > 1 ? `The game picks one of these ${usual.length} when the quest begins:` : undefined, tasks: usual }]),
    { says: "If the map has no place for it:", tasks: noPlace },
    otherwise.length > 1
      ? { says: `${without}${isOpen ? "" : ","} the game picks one of these ${otherwise.length}:`, tasks: otherwise }
      : { word: `${without}:`, tasks: otherwise },
  ];
  return groups.filter((group) => group.tasks.length > 0);
}

/** Those whose conditions are too long to stand open. */
export const withHiddenConditions = ({ tasks, decided }: Pick<QuestAnswerOption, "tasks" | "decided">) =>
  decided || tasks.some(({ instead }) => instead === "otherwise") ? [] : tasks.filter(({ instead, atOnce }) => !instead && !atOnce);

/** What has to be done, with the name of the action in it as a link. */
export function objectiveOf({ objective, action }: QuestTask): Text | null {
  if (!objective || !action) return objective;
  return objective.flatMap((piece) => {
    const [before, ...after] = piece.link ? [] : (piece.text ?? "").split(action.name);
    if (after.length === 0) return piece;
    return [before, action.name, after.join(action.name)]
      .filter(Boolean)
      .map((text) => (text === action.name ? { ...piece, text, link: action } : { ...piece, text }));
  });
}

export const taskInWords = ({ objective }: QuestTask) => textInWords(objective ?? []);

/** What tells a task from others with the same words: when it comes. Undefined where the file does not say it. */
export function caseInWords({ onlyIf, instead }: QuestTask): string | undefined {
  if (onlyIf.length > 0) return `If ${anyOf(onlyIf)}`;
  if (instead === "noPlace") return "If the map has no place for the other task";
  return instead === "otherwise" ? noOther : undefined;
}

const noOther = "If the game cannot give that one";

/** What stands instead of an objective where there is nothing to do. */
export function atOnceInWords({ onlyIf }: QuestTask, isAnswer: boolean): string {
  if (isAnswer) return "No task: your answer decides at once.";
  return `No task: goes on by itself${onlyIf.length > 0 ? ` as soon as ${anyOf(onlyIf)}` : ""}.`;
}

/**
 * What a row says behind the first objective: "or up to 2,000, or another task, the game decides", "most often this one, or another task, the
 * game decides", "only if you have a door, otherwise another task". Tasks with the same words and the same rewards are one for the player.
 */
export function otherTasksInWords([first, ...others]: QuestTask[], decided?: true): string {
  const unlike = others.filter((task) => taskInWords(task) !== taskInWords(first));
  return [upToInWords(first), ...(unlike.length > 0 ? otherwiseInWords(first, unlike, decided) : [])].filter(Boolean).join(", ");
}

function otherwiseInWords(first: QuestTask, others: QuestTask[], decided?: true) {
  if (!decided && others.some(({ instead }) => !instead)) return [oftenInWords(first), "or another task, the game decides"];
  return others[0].instead === "noPlace" ? ["or another task if the map has no place for it"] : [onlyIfInWords(first), "otherwise another task"];
}

/** The word before a task that is not the first one. */
export const beforeInWords = ({ instead }: QuestTask) =>
  instead ? { noPlace: "or if the map has no place for it", otherwise: "otherwise" }[instead] : "or";

/** Those after which it has to be said that the game draws one: the last of those that it draws from. */
export function lastDrawn(tasks: QuestTask[], decided?: true): QuestTask[] {
  const { usual = [], otherwise = [] } = Object.groupBy(tasks, ({ instead }) => instead ?? "usual");
  return [decided ? [] : usual, otherwise].filter((drawn) => drawn.length > 1).map((drawn) => drawn[drawn.length - 1]);
}

export const onlyIfInWords = ({ onlyIf }: QuestTask) => onlyIf.length > 0 && `only if ${anyOf(onlyIf)}`;

/** "or up to 2,000", for those who have more. */
export function upToInWords({ numbers }: QuestTask): string | undefined {
  const highest = numbers.at(-1);
  return highest && `or up to ${highest.number.toLocaleString("en")}`;
}

/** Not "most often" alone: after an objective that would be how often to do it. */
export const oftenInWords = ({ mostOften }: QuestTask) => mostOften && "most often this one";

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
