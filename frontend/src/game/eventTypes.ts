/** The answers for the events. The rules at the top of types.ts hold here too. */
import type { Outcomes, QuestWait, TalkPage } from "./questTypes";
import type { Heading, Ref, ThingWithFiles } from "./types";

/** GET /api/game/events: all that a player can get, by name, without the talk. */
export interface EventsAnswer {
  events: EventRow[];
}

/** An event as a row says it. Every part means the same as in `EventAnswer`. Its answers have no `says`: that is only in the event itself. */
export interface EventRow {
  ref: Ref;
  moment: EventMoment;
  onlyFor: Ref[];
  notFor: Ref[];
  answers: EventChoice[];
}

/** GET /api/game/events/{key} */
export interface EventAnswer extends ThingWithFiles {
  ref: Ref;
  heading: Heading;
  /** What lets it come. "Can come when", not "comes when": the game draws among those that can. */
  moment: EventMoment;
  /** Only who plays one of these can get it. Empty: everybody. */
  onlyFor: Ref[];
  /** Who plays one of these never gets it. */
  notFor: Ref[];
  /** Only who plays one of these can bring the moment about; the others in the same game then get the event, too. Empty: it does not say so. */
  broughtBy: Ref[];
  /** What else must hold. */
  comes?: QuestWait;
  /** Once in a game for each empire. Absent: it comes again when the others of its kind have come. */
  once?: true;
  /** What is said when the buttons appear. */
  question: TalkPage[];
  answers: EventChoice[];
  /** Answers that nobody gets: the event never comes to those whom they are for. */
  nobodys: { word: string; onlyFor: Ref[] }[];
  opening: TalkPage[];
  /** What is said after each answer, in the order of the answers. */
  after: TalkPage[][];
}

/** The game leaves an answer out when its conditions do not hold. What the event asks for already does not stand here again. */
export interface EventChoice {
  /** On the button. */
  word: string;
  /** The sentence below the word. */
  says?: string;
  /** All of these must hold. The words stand after "if". */
  onlyIf: string[];
  onlyFor: Ref[];
  notFor: Ref[];
  gives: Outcomes;
  /** It gives something that stays. Dust and other things to spend do not count, and neither does what ends after some turns. */
  lasting?: true;
  /** Something in it is a loss: one of the shown outcomes has `gain: false` or is `mixed`. An army that comes for a fight counts. */
  costs?: true;
}

/**
 * | moment | |
 * | --- | --- |
 * | `turnBegins` | the start of a turn, and nothing else |
 * | `curiosity`, `naturalWonder` | the player finds one |
 * | `doomwraith` | its Influence on a City or Camp of the player is full |
 * | `monsoon`, `war` | goes on |
 * | `tidefall` | was a short time ago |
 * | `council` | the action of a faction calls for it, see `broughtBy` |
 * | `razingBegins`, `razed`, `battleWon` | the conditions say who is who |
 * | `friendKilled`, `partnerKilled` | of a Hero |
 */
export type EventMoment =
  | "battleWon"
  | "council"
  | "curiosity"
  | "doomwraith"
  | "friendKilled"
  | "monsoon"
  | "naturalWonder"
  | "partnerKilled"
  | "razed"
  | "razingBegins"
  | "tidefall"
  | "turnBegins"
  | "war";
