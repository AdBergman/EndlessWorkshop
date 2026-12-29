/**
 * What the backend answers under /api/game. Written by hand; the files in answers/ are written by backend tests, so
 * TypeScript fails when the two differ.
 *
 *   T | null     null: the game file does not say. Print "Not known", never 0.
 *   field?: T    absent: there is none, or it does not apply. Print nothing, or the words of the page.
 *   T[]          empty: none.
 */

import type { QuestPlace } from "./questTypes";
import type { Deed } from "./winningTypes";

/** Everything with a page of its own. */
export type Kind =
  | "ability"
  | "action"
  | "battleSkill"
  | "constructionAction"
  | "costModifier"
  | "councilorEffect"
  | "deed"
  | "district"
  | "equipment"
  | "eraEffect"
  | "extractor"
  | "factionAction"
  | "hero"
  | "heroSkill"
  | "heroSkillTree"
  | "improvement"
  | "majorFaction"
  | "minorFaction"
  | "narrativeEvent"
  | "naturalWonder"
  | "notable"
  | "partnerEffect"
  | "pointOfInterest"
  | "population"
  | "quest"
  | "resource"
  | "resourceDeposit"
  | "status"
  | "technology"
  | "term"
  | "terrain"
  | "trait"
  | "treaty"
  | "unit"
  | "unitClass"
  | "victoryCondition"
  | "victoryPath";

/** A link. The page makes the address from kind and key; it never reads anything out of a key. */
export interface Ref {
  kind: Kind;
  key: string;
  name: string;
}

/** What the page of a quest or an event is called in a tab and in a search. The server writes the same into the page that it sends. */
export interface Heading {
  title: string;
  description: string;
}

/** Where the server says that a thing opens. Null for a kind that opens in the Codex. */
export type Openings = { thing: Ref; address: string | null }[];

/** What a City can give. */
export type YieldKind = "approval" | "dust" | "food" | "fortification" | "industry" | "influence" | "science";

/** Text ready to print, in pieces. Pieces follow each other without a space; "\n" is a line break. */
export type Text = Piece[];

export interface Piece {
  /** Absent for a piece that is only an icon: its word already stands beside it. */
  text?: string;
  /** The name of a game icon. It stands before the text. */
  icon?: string;
  link?: Ref;
  bold?: true;
  italic?: true;
}

/** One line of what a thing does. */
export interface EffectLine {
  /** What the game's tooltip says, or a sentence that means the same as its formula. */
  text: Text;
  /** What the game counts with, where the text is a sentence in its place: "The game counts: …". */
  formula?: string;
  /** Belongs under the line before it, such as "When it burns:". */
  under?: true;
  /**
   * Only where the tooltip is wrong or leaves the amount open: the whole amount by the game's rules. The text then holds all lines of the
   * tooltip about this amount. Over a wrong one, print this one first, and the text small below it: "The game's tooltip says …".
   */
  really?: {
    /** What it is an amount of: "Shield: 8 per Determination + 4 per Might". Absent: amount is a whole sentence, "Defense reduces the damage". */
    of?: string;
    /** With its unit: "3% per Intuition". Never add a "%" where none stands. */
    amount: string;
    /** The tooltip has no amount, "When winning a Battle:". Print the text first, and this behind it. */
    leftOpen?: true;
  };
  /** The game applies this effect and hides it from the player. So far only in the answer for a faction. */
  notInTooltip?: true;
  /** Only in the lists called "never": the tooltip says it, and the data of the thing has nothing that does it. */
  noSuchEffect?: true;
  /** What it does to the yields of an empire. Absent: it is about something else. */
  change?: Change;
}

export interface Change {
  /** It saves where less has to be paid, "-15 Industry cost", and takes where more has to be paid or there is less of it. */
  how: "gives" | "saves" | "takes";
  /** Empty where it takes what is no yield, such as a Friend of a Hero. */
  of: YieldKind[];
}

/** A thing that can have more in the game's files, for who makes mods. */
export interface ThingWithFiles {
  /** What GET /api/game/things/{key}/files has about it. Absent: nothing, and no page offers it. */
  inFiles?: "values" | "onlyAskedFor";
}

/** GET /api/game/info: what is true for the whole game. */
export interface InfoAnswer {
  /** The version of the game that the numbers on this site come from. */
  gameVersion: string;
  /** How much of the game data could not be read. For the release, not for a page. */
  leftOut: number;
  /** The factions a player can choose, by name. */
  majorFactions: MajorFaction[];
  /** How many Eras a game has. */
  eras: number;
}

export interface MajorFaction extends Ref {
  /** What is worth nothing to it: Food for the Last Lords. */
  noUseFor: YieldKind[];
}

/** GET /api/game/things/{key}/preview: a tooltip. What kind of thing it is, what it does and where it comes from. Never its tale. */
export interface Preview {
  ref: Ref;
  /** "Technology, Era 1". */
  is: string;
  /** What opens in its place: for a higher level of a District, and for the key of an old link. Absent: it opens itself. */
  page?: Ref;
  /** Its own, or the only one that can have it. Absent: it belongs to nobody, or to several. */
  faction?: Ref;
  /** What the game says about it. Absent: nothing, or only a tale. */
  text?: Text;
  /** At most six. */
  effects: EffectLine[];
  /**
   * Lines of its tooltip that never happen by the rules of the game. They are not among the effects. Print them apart: "By the game's rules this
   * never happens". Absent: there are none.
   */
  never?: EffectLine[];
  /** A sentence: "Needs 5 Ametrine Population." Absent: nothing gives it, or a page that names it says so already. */
  from?: string;
}

/**
 * What a list of the Codex holds. A reason of public opinion is a status for the file, and `ref.kind` says so, but it stands in a list of its
 * own: a player who looks for a status does not mean it.
 */
export type ListKind = Kind | "publicOpinion" | "activeSkill";

/** Who can have a status. A settlement is a City or a Camp. */
export type StatusOn =
  | "army"
  | "empire"
  | "haven"
  | "hero"
  | "observatory"
  | "population"
  | "publicOpinion"
  | "settlement"
  | "territory"
  | "unit";

/**
 * GET /api/game/search?q=: the best hits first. Things that would look the same are one hit, and so is one action that the file has twice.
 * - `kind=trait` or `kind=status,ability` leaves only these. Without `q` it is the whole list of these kinds, by name.
 * - `most=100` hits at once, 20 if nothing is said and never more than 500. `from=100` goes on after the first 100.
 */
export interface SearchAnswer {
  /** The question as it was typed. */
  q: string;
  /** How many hits there are for this question and these kinds. */
  all: number;
  /** For this question, whatever `kind` says: how many hits of each kind, the most first. */
  kinds: { kind: ListKind; count: number }[];
  hits: Hit[];
}

export interface Hit {
  ref: Ref;
  /** As in a Preview. */
  faction?: Ref;
  /** Of a technology, an improvement or a District: the factions that can have it. Absent: all of them, or it is something else. */
  onlyFor?: Ref[];
  /** What a trait costs in a faction of your own. A faction can have another trait with the same name, and that one has none. */
  points?: number;
  /** Of a quest that belongs to a story. The steps of a chapter have the same name, and only this tells them apart. */
  place?: QuestPlace;
  /**
   * Of a status: who can have it. There are two called Immobile, one for an army on the map and one for a unit in a battle. A hit with
   * "publicOpinion" stands in the list of that name.
   */
  on?: StatusOn;
  inBattle?: true;
  /**
   * The words that match, or if the name matches, the first thing the game says about it. Of a quest or an event these are the words on
   * its buttons: "Hunt Down / Ensnare". Absent: it says nothing.
   */
  line?: string;
  /** What brings the status, by kind, the most first. A single one has its name. Absent: the file does not say. */
  from?: { kind: Kind; count: number; name?: string }[];
  /** Of a unit or a building: the ways to get it. Absent: there is none to tell. */
  sources?: Source[];
  /** Neither its name nor its words have what was typed, only its key has it. */
  byKey?: true;
}

export interface Cost {
  /** recruit: the price of a first form. upgrade: the price of evolving a unit into it. build: the price in a City. */
  purpose: "recruit" | "upgrade" | "build";
  /** Absent when the price is a rule. */
  amount?: number;
  /** For a price that depends on what the player has built, in the game's words: "40 + 10 × Lamp Posts". No unit has one today. */
  rule?: string;
  /**
   * The parts of a price that grows: the next one costs from, and each amount once for every District it counts. Only the Districts of
   * the same City count. So the first three cost from, from + a and from + 2a, where a is the sum of the amounts with itself.
   * Absent: it does not grow, or its rule is of another form; then print rule. A highest price and what a trait changes are only in rule.
   */
  grows?: {
    from: number;
    /** Empty: nothing that is built raises it, only a trait changes it. Then print from alone, without "from". */
    by: {
      amount: number;
      /** One of what is counted: "District", "Food District", "Altar". */
      per: string;
      /** The District with this price counts too. */
      itself: boolean;
    }[];
  };
  /** A resource or a term, such as Industry or Dust. */
  currency: Ref;
  /**
   * The price holds from this Era until the next entry of the same currency. The first entry is the price when the unit
   * can first be had. Absent: the same in every Era.
   */
  fromEra?: number;
  /** The game's data has it, but it looks like a leftover. Show it with that doubt, and never add it to a sum. */
  notConfirmed?: true;
}

export interface Source {
  way:
    | "ability"
    /** It can be among the heroes that a player is offered. */
    | "draw"
    | "eraEffect"
    | "event"
    | "evolution"
    | "gauge"
    /** A hero comes with it. */
    | "heroGear"
    /** A hero who has learned the skill can make or find it. */
    | "heroSkill"
    | "improvement"
    /** A hero whom everybody can hire. Nothing else is on the market. */
    | "market"
    | "minorFaction"
    | "population"
    /** It comes with the profile of the player, from outside the game. */
    | "profile"
    | "quest"
    | "startingArmy"
    | "technology"
    | "trait"
    | "victoryPath"
    | "worldHero";
  /** What gives it; for startingArmy the trait that sets the army. Absent: it has no page. */
  from?: Ref;
  /** Its name when it has no page. Both absent: the game has no name for it. */
  name?: string;
  /** What the player has to answer in the quest, in the words of the button. Absent: the answer does not matter. */
  answer?: string;
  /** build: may then be built in a city. evolution: may then be evolved. research: may then be researched. Absent: gives the thing itself. */
  opens?: "build" | "evolution" | "research";
  era?: number;
  /** Which step of the gauge or population. */
  step?: number;
  /** Only in some versions of the quest. */
  sometimes: boolean;
  /** It gives one of several things, so perhaps another. Say "can give", never "gives". */
  oneOfSeveral?: true;
  /** So many things there are of which it gives one. Absent: the file does not say it. */
  oneOf?: number;
  /** Only for these factions of the game. Empty: for all of them. Factions that players make are not counted. */
  onlyFor: Ref[];
}

export interface Ability {
  ref: Ref;
  effects: EffectLine[];
  /**
   * Lines of its tooltip that never happen by the rules of the game. They are not among the effects. Print them apart: "By the game's rules this
   * never happens". Absent: there are none.
   */
  never?: EffectLine[];
  /** Comes with the class of a unit, and says what the class says already, sometimes in other words. */
  ofClass?: true;
  /** Absent: it always works. */
  active?: Active;
}

/** How an ability or a skill is used in a battle. */
export interface Active {
  /** How often, in words: "Once in a battle". */
  use: string;
  /** In tiles, how far away it can be used. 0: where the hero or unit stands. Absent: as far as its own attack. */
  range?: number;
  /** How many tiles it hits at once, with the one it is used on. 1: only that one. Null: not known. */
  tiles: number | null;
  /** These tiles are the one it is used on and the six around it. With range 0: "around the Hero, up to 1 tile away". */
  around?: true;
  /**
   * The attributes of a hero that raise its amounts. Empty: none; they can still grow with the level of the hero. Null: not known. The names
   * for players are in the attributes of HeroesAnswer.
   */
  growsWith: ("might" | "determination" | "intuition" | "resilience")[] | null;
}

/**
 * GET /api/game/statuses: by its key, what a status does to a unit, in so few words that they fit behind its name: "-50% Defense".
 * A status that takes more to say is not there.
 */
export type StatusWords = Record<string, string>;

/** What Approval is good for, what raises it and why it falls. Null and an empty list are not known. */
export interface Approval {
  /** Every City has it before anything else counts. */
  start: number | null;
  /** The lowest one first. Each ends below `to`, and the last one goes up to it. */
  steps: ApprovalStep[];
  vocations: Vocation[];
  cityCap: CityCap;
  /** What raises it as soon as it is researched. */
  technologies: ApprovalFromTechnology[];
  /**
   * Councilors, Anomalies, peoples, minor factions as a Protectorate, statuses and traits of Heroes that raise it, with the game's own lines
   * about that. Of each kind the greatest first. What a City builds stands in the answer about Cities.
   */
  gains: ApprovalCause[];
  /** Improvements, peoples, Councilors and statuses that take some, in the same way. */
  losses: ApprovalCause[];
  /** Some answers in events give one of these amounts for a time, and some take one: those are below 0. */
  givenByEvents: ForATime[];
  takenByEvents: ForATime[];
  overthrow: Overthrow | null;
  fromFactions: ApprovalFromTrait[];
  /** What only the empires of one faction do when they want to. */
  fromActions: ApprovalAction[];
  /** For these a tile beside a River or a Lake gives none, nor any other yield. */
  noneByWater: Ref[];
  /** Districts that give a share of what their own tile gives, and so only where the tile gives some. */
  ofTheirTile: Ref[];
}

export interface ApprovalFromTechnology {
  by: Ref;
  era?: number;
  lowestPrice?: number;
  lines: EffectLine[];
  /** Empty: all of them. */
  onlyFor: Ref[];
}

export interface ApprovalCause {
  by: Ref;
  /** So many of the people an empire must have, and the factions that need another number. */
  needs?: { at: string; exceptions: { at: string; factions: Ref[] }[] };
  /** Without a line, how much it takes is not one number. */
  lines: EffectLine[];
  /** The factions that can have it and get something from it. Empty: all of them. */
  onlyFor: Ref[];
}

export interface ForATime {
  turns: number;
  amounts: number[];
}

/** A trait that raises it. What stands under a heading comes with the heading. */
export interface ApprovalFromTrait {
  faction: Ref;
  trait: Ref;
  /** What gives the trait. Absent: the faction begins with it. */
  quest?: Ref;
  lines: EffectLine[];
  /**
   * What has to be built before it raises anything, one after the other: the second one is made of the first. Without `opener` it is not known
   * which technology that needs. Absent: nothing has to be built.
   */
  first?: { stages: { thing: Ref; price: ApprovalPrice; turns?: number }[]; opener?: Ref; era?: number };
}

/** `rises`: it is higher later, so print "from 50 Dust". */
export interface ApprovalPrice {
  amount: number;
  rises: boolean;
  currency: Ref;
}

export interface ApprovalAction {
  faction: Ref;
  action: Ref;
  /** It reaches the City that is chosen for it, and no other. */
  inOneCity: boolean;
  /** How long it lasts at the first level. Absent: it has no time of its own. */
  turns?: number;
  /** Those in which it raises Approval, with the quest that leads there first. A price that is absent follows a rule in another form. */
  stances: { name: string; quest: Ref; price?: ApprovalPrice }[];
  /** `stances` is empty for a line that holds in all of them. `later`: only once a later chapter has changed the stance. */
  gains: { stances: string[]; later: boolean; turns?: number; line: EffectLine }[];
}

/** What comes when the average of all Cities stays at the lowest step. All in turns at Normal speed. */
export interface Overthrow {
  after: number;
  lasts: number;
  /** What every City loses as long as it lasts. */
  inCities: Share[];
  /** Approval for every City when it is over, and for how long. */
  gives: number;
  givesFor: number;
}

export interface ApprovalStep {
  name: string;
  from: number;
  to: number;
  inCity: Share[];
  /** From the average of all Cities. */
  inEmpire: Share[];
}

/** In percent, below 0 for a loss. */
export interface Share {
  of: YieldKind;
  percent: number;
}

/** What people work as, such as Citizens. */
export interface Vocation {
  name: string;
  /** Only who finds no room in the others is here. */
  whenFull: boolean;
  /** What everybody there gives, below 0 what they take. */
  each: YieldAmount[];
  /** The factions for which it is something else. */
  exceptions: VocationForFaction[];
}

export interface VocationForFaction {
  faction: Ref;
  each: YieldAmount[];
  /** What each of its own people gives there on top of that, below 0 what they take. */
  own?: { people: Ref; approval: number };
}

export interface YieldAmount {
  of: YieldKind;
  amount: number;
}

export interface CityCap {
  start: number | null;
  /** What the first City above it takes from every City, and then each further one. */
  first: number | null;
  further: number | null;
  changes: CapChange[];
}

/** Without `adds` and without `most` there is no City Cap any more. */
export interface CapChange {
  /** Below 0 for less. */
  adds?: number;
  /** It stays there, whatever else adds to it. */
  most?: number;
  era?: number;
  deed?: Deed;
  /** It comes with this step of a gauge of the factions. Without a unit the game has no word for what it counts. */
  gauge?: { name: string; at: number; unit?: string };
  /** So many more can belong to each City. */
  territories?: number;
  /** Empty: everybody. */
  factions: Ref[];
}
