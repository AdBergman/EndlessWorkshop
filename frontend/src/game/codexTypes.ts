import type { OtherMeal, Population } from "./factionTypes";
import type { Active, EffectLine, Kind, ListKind, Ref, StatusOn, Text, ThingWithFiles } from "./types";

/**
 * GET /api/game/things/{key}: what the Codex says about one thing. Every key answers that has a page or stands in a list; an old key answers
 * with what took its place. A part without anything in it is not there. The page has the words for every part.
 */
export interface ThingAnswer extends ThingWithFiles {
  ref: Ref;
  /** What opens in its place: for a higher level of a District, and for the key of an old link. */
  page?: Ref;
  faction?: Ref;
  /** What the game says about it. */
  text?: Text;
  /** A sentence with the name that some of the game's texts have for it. */
  alsoCalled?: string;
  /** What the game says about it and is not true any more, with its heading. */
  outOfDate?: { heading: string; text: Text };
  /** All that the game has about it is a text that it marks as not finished. */
  onlyADraft?: true;
  effects?: EffectLine[];
  /** Lines of its tooltip that never happen by the rules of the game. */
  never?: EffectLine[];
  /** The tale of it. */
  lore?: Text;
  /** Only for a status. */
  status?: StatusFacts;
  /** How an ability is used in a battle. Absent: it always works. */
  active?: Active;
  /** Only for a population: what it needs, and what enough of it brings. */
  people?: People;
  /** What a Notable or an effect in the Council is there: "Economic Councilor". It works in any seat. */
  councilor?: string;
  /** What a trait costs in a faction of the player's own. */
  points?: number;
  /** That an Era effect comes with. */
  era?: number;
  /** Nobody has this ability: the game applies it to every Unit. */
  ruleOfBattle?: true;
  /** A way to win that the settings of the standard game do not have. */
  notInTheStandardGame?: true;
  /** What a player can get stands first by kind: classes, units, abilities, heroes, skills, items, factions. */
  whoHas?: Owner[];
  /** Only for what somebody does in the Council: who can do it, too, and has no page. */
  council?: CouncilPeople;
  broughtBy?: Cause[];
  /** Only from one who has it to others: no way to get it. */
  spreadBy?: Cause[];
  /**
   * Only for abilities, notables, statuses and traits, where nothing stands that has it or gives it. "nothing": "Nothing in the game's files
   * gives it. Either the game sets it itself, or it is not used." "notKnown": something in the files names it, and they do not say how a player
   * comes by it.
   */
  origin?: "nothing" | "notKnown";
  /** How a status ends by itself stands in `status`. */
  takenAwayBy?: Cause[];
  /** What comes with it, or what it brings about. */
  brings?: Brought[];
  /** What cannot be had or done without it. */
  neededBy?: Ref[];
  /** What cannot be had or done with it. */
  notWith?: Ref[];
  /** What is different when it is there, by the condition. An `effects` line of theirs mostly says what. */
  askedForBy?: Asking[];
  /** For a status in a battle: whoever has this one gets nothing from these. */
  takesTheEffectOf?: Ref[];
  /** For a word of the game: whose texts link to it. Never say more than that. */
  namedIn?: Ref[];
  sameName?: SameName[];
}

/** Who or what has a thing. */
export interface Owner extends Ref {
  /** Whose skill, trait or unit it is. Absent: of no faction alone. */
  faction?: Ref;
}

export interface People {
  /** The same as on the page of its faction. */
  of: Population;
  /** What the first one costs a City. Absent: no Food makes it, or the file does not say. */
  baseFoodCost?: number;
  /** The factions with which it does not eat Food. Empty for the people that only one faction has. */
  otherMeals: OtherMeal[];
}

export interface StatusFacts {
  on: StatusOn;
  inBattle?: true;
  /** For whoever has it, as a whole. It gives the word and the colour of the icon, never the colour of a line: some have lines of both sorts. */
  good: boolean;
  turns?: number;
  /** It stays until something takes it away. Without this and without turns, what brings it says how long. */
  forGood?: true;
  /** What ends it earlier in a battle. */
  ends?: StatusEnd[];
  /** The game brings it by a rule of its own. */
  setByTheGame?: true;
  /** "Some Monsoons give it to the armies of Minor Factions." */
  fromMonsoons?: true;
  /** The same status in a stronger form: whoever has one of these gets nothing from this one. */
  noEffectWhile?: Ref[];
  /** Whoever has one of these good ones gets nothing from this bad one. */
  immuneWith?: Ref[];
}

export interface StatusEnd {
  /** "at the end of the round" */
  when: string;
  /** All of this must hold, in words. */
  onlyIf: string[];
  /**
   * Who loses it. With "itself", "this Unit" in the words is the one that has the status. With anything else it is the one that acts, so with
   * "target" it is the attacker: Marked, Illuminated and Terrorized end like that.
   */
  on: Reach;
}

/** Who gets a status in a battle, seen from the unit that has the ability. */
export type Reach =
  | "itself"
  | "allies"
  | "enemies"
  | "alliesBesideIt"
  | "enemiesBesideIt"
  | "attacker"
  | "target"
  | "alliesOfTarget"
  | "enemiesOfTarget"
  | "alliesBesideTarget"
  | "enemiesBesideTarget"
  /** The enemies beside the unit when it defends. The others get it when it attacks. */
  | "enemiesBesideDefender"
  /** Everybody beside the empty Tile to which the unit teleports. */
  | "besideNewTile";

export interface Cause {
  by: Ref;
  /** The answer of a quest or an event that brings it. Absent: nothing is asked. */
  answer?: string;
  /** Only in this attitude of the faction. */
  stance?: string;
  /** For a treaty. */
  when?: "signed" | "cancelled";
  reaches?: Reach[];
  /** In a battle: "for this Battle Round", or "until the Battle ends or something takes it away". */
  lasts?: "round" | "battle";
  /** What comes from here stays so long, whatever the status itself says. Without this and `forGood`, the status itself says it. */
  turns?: number;
  /** What comes from here stays until something takes it away, also where the status itself says turns. */
  forGood?: true;
  /** It can also not come: by chance, or because more must hold. */
  notAlways?: true;
  /** Who has the ability or the trait that brings it. */
  who?: Owner[];
  /** Why nobody has it, as in the entry of the ability itself. */
  origin?: ThingAnswer["origin"];
  /** Nobody has it either: the game applies it to every unit. */
  ruleOfBattle?: true;
}

export interface Asking {
  /**
   * "If the target has the status Encircled". Absent for what no condition says: then either all of them are quests, or none is, and an
   * effect of each is about it.
   */
  words?: string;
  by: Cause[];
}

/**
 * GET /api/game/things/{key}/files: what somebody who makes mods asks besides, about anything with a key. Only for a thing with a page of its own
 * does it say what asks for it: of all others the entry does.
 */
export interface InTheFilesAnswer {
  /** The numbers that the words on the page say in another way. Absent: there is none. */
  values?: FileValue[];
  askedForBy?: Asking[];
}

export interface FileValue {
  /** Its name in the file: the property that an effect changes, or the rule or the modifier of a price or an amount. */
  what: string;
  how: "adds" | "subtracts" | "multiplies" | "divides" | "addsAShare" | "sets" | "atLeast" | "atMost";
  /** "0.2", or a sum with the names of the file: "0.02 × VeterancyLevel". */
  value: string;
  /** The key of another record that has it: what a building adds beside a River is not in the record of the building. */
  in?: string;
}

export interface CouncilPeople {
  /** Notables whom the game makes up. It draws what they do in the Council; how likely each is, is not known. */
  random: RandomNotables[];
  /** Who come with a quest and stand in no list. Without an answer every answer brings them. */
  heroes: { name: string; quest: Ref; answer?: string }[];
}

export interface RandomNotables {
  /** The first one. In every later one it is possible, too. */
  era: number;
  /** Only Notables of this faction, and only in an empire with its affinity. */
  of?: Ref;
  /** Not the Notables of this faction in an empire with its affinity, but all others. */
  notOf?: Ref;
}

export interface Brought {
  ref: Ref;
  /** Only where nothing else says it: of statuses, abilities, traits and what somebody does in the Council. */
  effects?: EffectLine[];
  /** As in the entry of it. */
  onlyADraft?: true;
  reaches?: Reach[];
  lasts?: "round" | "battle";
  /** It brings a status only to more units, from one that has it already. */
  onlySpread?: true;
}

/** What tells the other thing from this one. Neither `says` nor `saysNothingElse` nor `onlyADraft`: the game has no words about it. */
export interface SameName {
  ref: Ref;
  faction?: Ref;
  /** Of a status. There are two called Immobile, one for an army and one in a battle. */
  on?: StatusOn;
  inBattle?: true;
  /**
   * The first effect that this thing does not have too. With a second one the first is a heading, "When using this Active Skill:".
   * Without such an effect the paragraphs of its text that this thing does not have.
   */
  says?: EffectLine[];
  /** All that the game says about the other one it also says about this one. */
  saysNothingElse?: true;
  /** As in the entry of it. */
  onlyADraft?: true;
  /** From here on only without `says`: then who has the other one, or what brings it, tells the two apart. */
  whoHas?: Ref[];
  broughtBy?: Ref[];
  origin?: ThingAnswer["origin"];
}

/** GET /api/game/codex: the front. */
export interface CodexAnswer {
  /**
   * How many rows the list of each kind has, wherever that list stands: Units on their own page, Traits in the Codex (`search?kind=trait`),
   * abilities and statuses side by side. Several kinds in one list simply add up. `quest` counts the quests of the stories without the roads
   * after a failure, and the others. `ability` has the 23 rules of battle in it.
   */
  kinds: { kind: ListKind; count: number }[];
}

/** GET /api/game/words: the words that the game explains, by name, with everything it says about them. */
export interface WordsAnswer {
  /** With `saysAll` its entry has nothing besides the text. */
  words: { ref: Ref; text?: Text; saysAll?: true }[];
}

/** /api/game/codex/rows?kind=trait: the list of a kind that has no page but the Codex, by name. */
export interface KindAnswer {
  rows: KindRow[];
}

/** What a list says of one thing. Its entry says all of it: ThingAnswer. */
export interface KindRow {
  ref: Ref;
  faction?: Ref;
  /** The factions that have a power, if there are several. Then no single one stands there. */
  onlyFor?: Ref[];
  /** What a trait costs in a faction of your own. */
  points?: number;
  /** That an Era effect comes with. */
  era?: number;
  /** What a Notable or an effect in the Council is there: "Defense Councilor". */
  councilor?: string;
  /** How long an empire keeps this opinion. */
  turns?: number;
  text?: Text;
  effects?: EffectLine[];
  /** What comes with it. Only where the game has no line about what it does itself. */
  brings?: Ref[];
  /** The first of those that have it or give it, besides its faction. */
  from?: Ref[];
  /** How many others do. */
  more?: number;
  /** Why nobody stands there. */
  origin?: ThingAnswer["origin"];
  /** Its entry has nothing besides, so there is nothing to open under it. */
  saysAll?: true;
}

/** GET /api/game/effects: all abilities and statuses, by group and name. What empires think of each other is not among them. */
export interface EffectsAnswer {
  effects: EffectRow[];
}

export interface EffectRow {
  /** An ability or a status. */
  ref: Ref;
  group: EffectGroup;
  /** A bad status. Gives the word and the colour of the icon, never the colour of a line: some have good and bad lines. */
  negative?: true;
  turns?: number;
  /** How long a battle status stays. With both it depends on what brings it. Absent: the file does not say, or it has turns. */
  lasts?: ("round" | "battle")[];
  /** Something in the battle can end it before that. Its entry says what. */
  endsEarlier?: true;
  /** All that the game says. Without text, onlyADraft, effects and never, the game says nothing about it. */
  text?: Text;
  onlyADraft?: true;
  effects?: EffectLine[];
  /** Lines of its tooltip that never happen by the rules of the game. */
  never?: EffectLine[];
  /**
   * Only of abilities. An ability without it does none of these in a battle, and that is known. It can still change numbers. For a status the
   * file has no such words, so a filter by these is a filter of abilities.
   */
  does?: Does[];
  /**
   * How many have it or bring it, by kind: `unit: 16` also counts the units with an ability that brings the status. Absent: `origin` or
   * `setByTheGame` says why, and a rule of battle is had by every unit.
   */
  who?: Partial<Record<Kind, number>>;
  setByTheGame?: true;
  origin?: ThingAnswer["origin"];
}

/** In the order of the answer. A status of a unit is one on the map, and the others are of an empire, a Hero, a Haven or a Territory. */
export type EffectGroup =
  | "battleStatus"
  | "unitStatus"
  | "activeSkill"
  | "passiveSkill"
  | "ruleOfBattle"
  | "settlementStatus"
  | "otherStatus";

export type Does = "damage" | "heal" | "shield" | "push" | "teleport" | "summon" | "givesStatus" | "takesStatusAway";
