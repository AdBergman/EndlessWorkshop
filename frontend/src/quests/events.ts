import type { EventAnswer, EventMoment, EventRow } from "@/game/eventTypes";
import type { QuestWait } from "@/game/questTypes";
import { theFactions } from "@/game/forWhom";
import type { Ref } from "@/game/types";
import { forWhomInWords } from "./words";

/** What lets an event come. In the order of the page: what lets most of them come is first. */
const moments: Record<EventMoment, string> = {
  turnBegins: "Start of a turn",
  curiosity: "Curiosity collected",
  doomwraith: "Doomwraith Influence on a City or Camp full",
  naturalWonder: "Natural Wonder found",
  monsoon: "Monsoon",
  tidefall: "After a Tidefall",
  war: "War",
  council: "Faction action",
  battleWon: "Battle won",
  friendKilled: "Friend of a Hero killed",
  partnerKilled: "Partner of a Hero killed",
  razingBegins: "Razing of a City or Camp begun",
  razed: "City or Camp razed",
};

export const momentInWords = ({ moment }: Pick<EventRow, "moment">) => moments[moment];

/** Events with the same moment. A moment with only one event is among the others. */
export interface GroupOfEvents {
  /** Undefined for the others: each of them says its own moment. */
  moment?: EventMoment;
  events: EventRow[];
}

export function groupsOfEvents(events: EventRow[]): GroupOfEvents[] {
  const of = (moment: string) => events.filter((event) => event.moment === moment);
  const all = Object.keys(moments) as EventMoment[];
  const groups: GroupOfEvents[] = all.filter((moment) => of(moment).length > 1).map((moment) => ({ moment, events: of(moment) }));
  const others = events.filter(({ moment }) => of(moment).length === 1);
  return others.length > 0 ? [...groups, { events: others }] : groups;
}

export const canGet = ({ onlyFor, notFor }: Pick<EventRow, "onlyFor" | "notFor">, { key }: Pick<Ref, "key">) =>
  (onlyFor.length === 0 || onlyFor.some((faction) => faction.key === key)) && !notFor.some((faction) => faction.key === key);

/** Who gets it. Somebody who plays a faction that gets it does not need to know who else does not. */
export const forWhom = (one: Pick<EventRow, "onlyFor" | "notFor">, faction?: Pick<Ref, "key">) =>
  !faction || !canGet(one, faction) ? forWhomInWords(one) : undefined;

/** Whom more than half of some events leave out. It is said once for all of them, and a row says only what is different. */
export function usuallyWithout(events: EventRow[]): Ref[] {
  const alike = Object.groupBy(events, ({ notFor }) => keysOf(notFor));
  return Object.values(alike).find((some = []) => some.length > events.length / 2)?.[0].notFor ?? [];
}

const keysOf = (factions: Ref[]) => factions.map(({ key }) => key).sort().join();

/** What is different in this one: "Also not for the Tahuks", "For all factions". */
export function forWhomBesides(event: EventRow, without: Ref[]): string | undefined {
  const { onlyFor, notFor } = event;
  if (without.length === 0 || onlyFor.length > 0) return forWhom(event);
  if (without.some((faction) => canGet(event, faction))) return `For all factions${notFor.length > 0 ? ` except ${theFactions(notFor)}` : ""}`;
  const others = notFor.filter(({ key }) => !without.some((faction) => faction.key === key));
  return others.length > 0 ? `Also not for ${theFactions(others)}` : undefined;
}

export interface EventFilters {
  /** The key of who plays. */
  faction?: string;
  /** Something that it gives stays. */
  stays: boolean;
  /** Something in it is a loss. */
  takes: boolean;
}

/** What stands in the address. */
export const filtersOf = (params: URLSearchParams): EventFilters => ({
  faction: params.get("faction") ?? undefined,
  stays: params.has("stays"),
  takes: params.has("takes"),
});

/** Those that fit, and apart from them those that the faction never gets. */
export function chosenOf(events: EventRow[], { faction: key, stays, takes }: EventFilters): { possible: EventRow[]; never: EventRow[] } {
  const fitting = events.filter(({ answers }) => (!stays || answers.some(({ lasting }) => lasting)) && (!takes || answers.some(({ costs }) => costs)));
  const isPossible = (event: EventRow) => !key || canGet(event, { key });
  return { possible: fitting.filter(isPossible), never: fitting.filter((event) => !isPossible(event)) };
}

/** "Start of a turn, from turn 30, with a councilor". */
export const triggerInWords = (event: Pick<EventAnswer, "moment" | "comes">) => [momentInWords(event), ...waitOf(event.comes)].join(", ");

const waitOf = ({ fromTurn, when }: QuestWait = {}) => [fromTurn && `from turn ${fromTurn}`, when].filter((part) => !!part);
