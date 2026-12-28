import type { EventAnswer, EventMoment, EventRow } from "@/game/eventTypes";
import type { QuestWait } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { allOf } from "@/game/words";
import { forWhomInWords } from "./words";

/** What lets an event come. The words stand after "can come". In the order of the page: what lets most of them come is first. */
const moments: Record<EventMoment, string> = {
  turnBegins: "at the start of a turn",
  curiosity: "when you collect a Curiosity",
  doomwraith: "when the Influence of a Doomwraith on a City or Camp of yours is full",
  naturalWonder: "when you find a Natural Wonder",
  monsoon: "during a Monsoon",
  tidefall: "shortly after a Tidefall",
  war: "during a war",
  council: "when an action of a faction calls for it",
  battleWon: "after a battle is won",
  friendKilled: "when the friend of a Hero is killed",
  partnerKilled: "when the partner of a Hero is killed",
  razingBegins: "when somebody begins to raze a City or Camp",
  razed: "when a City or Camp is razed",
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

/** "Can come at the start of a turn, from turn 30, if you have a councilor". */
export const comesInWords = (event: Pick<EventAnswer, "moment" | "comes">) =>
  `Can come ${[momentInWords(event), ...waitOf(event.comes)].join(", ")}`;

const waitOf = ({ fromTurn, onlyIf }: QuestWait = { onlyIf: [] }) =>
  [fromTurn && `from turn ${fromTurn}`, onlyIf.length > 0 && `if ${allOf(onlyIf)}`].filter((part) => !!part);
