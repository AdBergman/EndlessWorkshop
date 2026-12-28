import type { QuestAnswer, QuestStop, QuestTask, Talk, TalkPage } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { textInWords } from "@/game/words";
import type { Option } from "@/parts/Toolbar";
import { caseOf, speakerInWords } from "./words";

/** What a reader has chosen in a book. It stands in the history of the browser, so that a step back finds it again. */
export interface Reading {
  /** The quest that the book begins with. */
  from: QuestStop;
  /** By the key of the quest: the place of the answer, and that of the version of its talk. */
  picked: Record<string, { answer: number; version: number }>;
  /** The faction whose pages one sees. Empty: one that they do not name. Absent: nobody has chosen. */
  as?: string;
}

/** A page of the book. */
export interface Line {
  /** Undefined: only in another case than that of the pages before it something is said here. */
  page?: TalkPage;
  /** Nothing is ever said instead of it. */
  isAlone: boolean;
  /** What is said instead in another case. */
  others: TalkPage[];
}

/**
 * The same pages with the name of the advisor, where another of `all` says who advises the faction of the reader. The name of a leader can
 * change in a game.
 */
export function withAdvisor(pages: TalkPage[], all: TalkPage[], as: string): TalkPage[] {
  const isAdvisor = ({ by }: TalkPage) => by.role === "otherLeader";
  const by = all.find((page) => isAdvisor(page) && page.by.name && page.onlyFor.some(({ key }) => key === as))?.by;
  return by ? pages.map((page) => (isAdvisor(page) ? { ...page, by } : page)) : pages;
}

/**
 * The pages that the player of one faction sees. Where several stand instead of each other it is one of them, and what the
 * others ask for is ruled out from then on: so no page contradicts one before it.
 */
export function linesOf(pages: TalkPage[], as: string, ruledOut: string[]): { lines: Line[]; ruledOut: string[] } {
  const isSeen = ({ onlyFor, notFor }: TalkPage) =>
    (onlyFor.length === 0 || onlyFor.some(({ key }) => key === as)) && !notFor.some(({ key }) => key === as);
  const lines: Line[] = [];
  const out = new Set(ruledOut);
  const isRuledOut = (page: TalkPage) => {
    const words = caseOf(page);
    return !!words && out.has(words);
  };
  pages.forEach((page, index) => {
    const cases = pages.filter((other, place) => (place === index || page.insteadOf.includes(place)) && isSeen(other));
    // The first of them stands for all.
    if (cases[0] !== page) return;
    const taken = cases.find((one) => !isRuledOut(one));
    const others = cases.filter((one) => one !== taken);
    if (taken) others.flatMap((other) => caseOf(other) ?? []).forEach((words) => out.add(words));
    lines.push({
      page: taken,
      isAlone: others.length === 0,
      others: others.filter((other) => !taken || !isSaidAlike(other, taken)),
    });
  });
  return { lines, ruledOut: [...out] };
}

const isSaidAlike = (a: TalkPage, b: TalkPage) => isSameSpeaker(a, b) && textInWords(a.text) === textInWords(b.text);

export const isSameSpeaker = (a: TalkPage, b: TalkPage) => a.by.role === b.by.role && speakerInWords(a) === speakerInWords(b);

/**
 * As whom these pages can be read. Empty: everybody sees the same. Without `factions` everybody can get them, and all whom
 * the pages do not name see the same. `others`: the words for one of those.
 */
export function readersOf(pages: TalkPage[], factions: Ref[] | null, others = factions ? undefined : "Another faction"): Option[] {
  const named = new Map(pages.flatMap(({ onlyFor, notFor }) => [...onlyFor, ...notFor]).map((faction) => [faction.key, faction]));
  if (named.size === 0) return [];
  const all = factions ?? [...named.values()].sort((a, b) => a.name.localeCompare(b.name));
  return [...all.map(({ key, name }) => ({ value: key, name })), ...(others ? [{ value: "", name: others }] : [])];
}

export const readersOfQuest = ({ factions, customFaction, opening, talks }: QuestAnswer) =>
  readersOf(
    [opening, ...talks.flatMap(({ before, after }) => [before, after])].flat(),
    factions,
    factions && customFaction ? "A faction of your own" : undefined,
  );

/** As whom they are read as long as nobody has chosen: as the player's own faction, if that can get them. */
export function usualReader(readers: Option[], mine: string | undefined, isForAll: boolean): string {
  if (mine && readers.some(({ value }) => value === mine)) return mine;
  return mine && isForAll ? "" : (readers[0]?.value ?? "");
}

/** Tasks of an answer around which the same is said. */
export interface Version {
  tasks: QuestTask[];
  talk?: Talk;
  /** What is said around the same tasks in another case. */
  others: Talk[];
}

export function versionsOf({ answers, talks }: QuestAnswer, answer: number): Version[] {
  const { tasks } = answers[answer];
  const versions = new Map<string, Version>();
  for (const talk of talks) {
    if (talk.answer !== answer) continue;
    const known = versions.get(talk.tasks.join());
    if (known) known.others.push(talk);
    else versions.set(talk.tasks.join(), { tasks: talk.tasks.map((place) => tasks[place]), talk, others: [] });
  }
  return versions.size > 0 ? [...versions.values()] : [{ tasks, others: [] }];
}

/** What follows these tasks. A step that comes again until the game gives another of its tasks goes on where that one leads. */
export function nextOf({ ref, answers }: QuestAnswer, answer: number, { tasks: [task] }: Version): QuestStop | undefined {
  if (task?.leadsTo?.quest.key !== ref.key) return task?.leadsTo;
  return answers[answer].tasks.find(({ leadsTo }) => leadsTo && leadsTo.quest.key !== ref.key)?.leadsTo;
}
