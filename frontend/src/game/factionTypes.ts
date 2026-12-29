/** The answers for the factions. The rules at the top of types.ts hold here too. */
import type { Gift } from "./technologyTypes";
import type { Cost, EffectLine, Ref, Source, Text, ThingWithFiles } from "./types";

/** GET /api/game/factions: enough to choose one. Both lists by name, of the minor factions the peaceful ones first. */
export interface FactionsAnswer {
  major: MajorFactionLine[];
  minor: MinorFactionLine[];
  /** How the minor factions meet strangers, in the order of the list. */
  tempers: Temper[];
  winningOver: WinningOver;
  /** What every minor faction says alike. Absent: one of them says something else. */
  sameForAll: { joining?: Joining };
}

/** What holds for every minor faction, and so stands once. In all lists of factions here, an empty one means all of them. */
export interface WinningOver {
  /**
   * A minor faction that joins takes one slot. `by` is a technology, a trait or a Deed, which `asks` for something. Without it all empires
   * begin with these, and `fromTheStart` with it is a trait that a faction begins with. In the order of the game: from the start, by Era, and
   * the Deed.
   */
  protectorateSlots: { amount: number; by?: Ref; fromTheStart: boolean; era?: number; asks?: Text; onlyFor: Ref[] }[];
  /** What a City pays to rebuild a destroyed village in its Territory, which pacifies it too. Null: not known. */
  rebuilding: JoiningPrice | null;
  /** The factions with a trait that shuts this way to them. Here an empty list means none. */
  cannotBribe: Ref[];
  /** The same for the quest that pacifies the villages. */
  cannotParley: Ref[];
  /** Where a bribe costs nothing: what has to have reached the village. */
  freeBribe?: { where: Ref; onlyFor: Ref[] };
  /** What a hero can do about the price of a bribe, for the army that he leads. */
  bribeSkills: { skill: Ref; effects: EffectLine[]; heroes: { hero: Ref; faction?: Ref }[] }[];
  /** For whom the people of a minor faction do not eat what their entry says. */
  otherMeals: OtherMeal[];
  /** What the game calls the villages that the bonus of a Protectorate counts: only those of this one minor faction. */
  countsItsOwn?: string;
}

/** With neither `paidIn` nor `into` they eat nothing. */
export interface OtherMeal {
  faction: Ref;
  /** The trait behind it. Absent: it belongs to the faction itself. */
  by?: Ref;
  /** Each costs the same number of this instead of Food. */
  paidIn?: Ref;
  /** None of them stays: they turn into this. */
  into?: Ref;
}

/** The game's word for it, Peaceful or Hostile, and what the game says about that, line by line. */
export interface Temper {
  ref: Ref;
  says: Text[];
  /** The hostile ones do, and the others never. */
  attacksFirst: boolean;
}

export interface MajorFactionLine {
  ref: Ref;
  summary: Text;
  affinity: string;
  archetype: string;
  difficulty: string;
  /** The faction that it is a version of. */
  variantOf?: Ref;
  /** The army of the first turn, in which the same unit can stand twice, and then the technologies that are known from it on. */
  startsWith: Ref[];
  /** How many units and heroes stand on its page. */
  units: number;
  heroes: number;
}

export interface MinorFactionLine {
  ref: Ref;
  summary: Text;
  /** Peaceful or Hostile, as a word of the glossary. */
  temper: Ref;
  alliance: Alliance[];
  populations: Population[];
  /** What its people open with one of their steps. */
  buildings: BuildingRow[];
  /** The first form first. */
  units: Ref[];
  /** Its units are forms of the same one, so in most cases there is one class. */
  unitClasses: Ref[];
}

/**
 * GET /api/game/factions/{key} for a faction that a player can choose: everything that is only its own. Units, heroes, technologies and
 * buildings are short here; their own answers say the rest. `ref.kind` tells it from a minor faction.
 */
export interface MajorFactionAnswer extends ThingWithFiles {
  ref: Ref;
  quote: string;
  introduction: Text;
  summary: Text;
  lore: Text;
  affinity: string;
  /** What the affinity does for the whole empire, beside the traits. */
  affinityEffects: EffectLine[];
  difficulty: string;
  /** One word for how it is meant to be played, and what the game says about it. */
  archetype: string;
  archetypeText: Text;
  leader: string;
  /** The cards of the game's own introduction. */
  howItPlays: { title: string; text: Text }[];
  /**
   * Those that the game shows in the window of the empire, and those that it does not show there although they change something: all lines of
   * such a trait are `notInTooltip`.
   */
  traits: FactionTrait[];
  /** The army of the first turn. The same unit can stand here twice. */
  startsWith: Ref[];
  /** Its character when the computer plays it, in the game's words. */
  playedByTheComputer: ExplainedRef[];
  gauges: Gauge[];
  /** What the game says about the actions until the first stance: none of them can be done yet. Absent: it has no stances. */
  beforeTheStances?: { title: string; text: Text };
  stances: Stance[];
  actions: FactionAction[];
  /** What else not every faction can do, by name. `from`: the technology or trait that gives it. Empty: it can from the start. */
  otherPowers: (ExplainedRef & { from: Ref[] })[];
  /** What the game says about paying for actions that are projects. Absent: it has none. */
  howProjectsArePaid?: Text;
  /** How high the level can get for it that the prices of its actions grow with. Absent: they grow with none, or the game data does not say. */
  highestLevel?: number;
  /** Prices that only it pays. */
  prices: PriceRule[];
  /** Words of the glossary that belong to it alone, such as Coral. */
  terms: ExplainedRef[];
  /** Seats in the Council that only it has. The text says who can have it and when it opens. */
  ownSeats: { name: string; text: string }[];
  /** First forms first. */
  units: UnitRow[];
  /** Its own, and then those of others that no one else can get. */
  heroes: HeroRow[];
  /** Those that no other faction has, by Era. */
  technologies: TechnologyRow[];
  buildings: BuildingRow[];
  /** Those that others have too, and that its own technologies or its own people open. */
  sharedBuildings: BuildingRow[];
  /**
   * What more than half of the factions can have and it cannot. What it has an own version of, under the same name, is not here.
   * `openedByPeoples`: buildings that only other peoples open, and those do not live with it. They are not in the count.
   */
  cannotHave: { count: number; technologies: Ref[]; buildings: Ref[]; openedByPeoples: Ref[] };
  /** Those that no other faction has. The people it begins with come first. */
  populations: Population[];
  story: Story;
  /** The faction it is a version of, or its own versions. */
  versions: FactionVersion[];
}

export interface ExplainedRef {
  ref: Ref;
  text?: Text;
}

/** Without text, effects and gives: what it does is not known. The game data has no words for it. */
export interface FactionTrait extends ExplainedRef {
  effects: EffectLine[];
  gives: Ref[];
  /** Those that its lines name, such as Hunted, with what they do. */
  statuses: { ref: Ref; effects: EffectLine[] }[];
}

export interface Gauge {
  name: string;
  text?: Text;
  /** Of what its steps count: "Territories". Null: the game data has no word for it. */
  unit: string | null;
  /** What the game says when a step is lost again. Absent: it says nothing. */
  lost?: Text;
  steps: Step[];
}

/** A step of a gauge or of a population. */
export interface Step {
  number: number;
  /** What has to be reached: a number, on the page of a faction the one for this faction; or the game's rule for it: "5 - reduction". */
  at: string;
  /** The factions that have to reach something else. Empty on the page of a faction. */
  exceptions: { at: string; factions: Ref[] }[];
  /** What may be built or done from here on. */
  opens: Ref[];
  effects: EffectLine[];
}

/** An attitude that the story puts the empire into. */
export interface Stance {
  name: string;
  /** What it does at first, and then what later chapters make of it. A form that the game has, but that can never come, is not here. */
  forms: {
    /**
     * What leads to it. `answer` is what the player picks in this quest or, where the quest asks nothing, picked in the one before it.
     * Absent: nothing was asked. `sometimes`: the game draws one of several outcomes, and this is one of them.
     */
    openedBy: { quest: Ref; answer?: string; sometimes: boolean }[];
    /** What holds all the time. What only an action brings about stands with that action, and so does what happens to its price. */
    effects: EffectLine[];
    actions: ClergyView[];
  }[];
}

/** What the clergy thinks of an action of the faction. */
export interface ClergyView {
  action: Ref;
  /** The game's word for it: "Tolerated". */
  clergy: string;
  /** The action cannot be done in this stance. */
  forbidden: boolean;
  /** What this stance does to the price of the action: 0.5 is half of it. Absent: it leaves the price alone. */
  priceTimes?: number;
  /** What the action has to have reached, so that `gives` holds there. Absent: the lines say it themselves. */
  where?: "settlement" | "observatory" | "population";
  /** What the action gives in this stance, beside what its own text says. */
  gives: EffectLine[];
  /**
   * What follows for doing it. `settlements` are all cities and camps of the empire that did it. Without turns it does not end. Some have no
   * effects, and only the text says what they do.
   */
  then: { status: Ref; on: "settlements"; turns?: number; text?: Text; effects: EffectLine[] }[];
  /** How often an event in the Council follows, as a fraction: 0.5 is 50%. Absent: never. */
  councilEventChance?: number;
}

export interface FactionAction {
  ref: Ref;
  text: Text;
  /**
   * All of them are paid. The amount is a number, or the rule for it in words. `rises` is that rule in numbers. Absent: the price stays the
   * same, or its rule is of another form.
   */
  costs: { amount: string; currency: Ref; rises?: Rise }[];
  /** Turns until it can be used again, as a number or as a rule. Absent: it needs none. */
  cooldown?: string;
  /** How much it does, how far, how long and how likely. Its text leaves these out. */
  numbers: ActionNumber[];
}

export interface ActionNumber {
  /** `percent`: 80 is 80%. */
  unit: "damage" | "range" | "turns" | "percent";
  /** What it is a number of, in the game's words: "Eternal Sunshine Duration". Absent where the unit says it. */
  name?: string;
  amount: Rise;
}

/**
 * An amount that changes evenly, such as a price: `base`, and each part once for everything that it counts. It never gets higher than `most`. `times` names what the
 * sum is multiplied by. It is 1 as long as nothing changes it.
 */
export interface Rise {
  base: number;
  by: {
    /** Below 0 where it gets less. */
    amount: number;
    /** What is counted: "Holy Oculum level". Absent: the sentence of the price says it. */
    per?: string;
    /** It counts the Eras, and the first Era is one. */
    perEra: boolean;
  }[];
  most?: number;
  times?: string;
}

export interface PriceRule {
  /** A whole sentence with the thing, the amount and the currency. */
  text: string;
  /** The numbers of that sentence, for a price that is higher each time. Its base is the price while there is none of what it counts. */
  rises?: Rise;
  /**
   * What this faction can have that makes it higher or lower. A `share` of -0.25 is 25% less; `add` is added to the amount in the sentence.
   * The amount is null when it is not one number: then it is not known.
   */
  changedBy: { by: Ref; how: "add" | "share" | "times" | "other"; amount: number | null }[];
}

/** The fields are those of a Unit. */
export interface UnitRow {
  ref: Ref;
  unitClass: Ref;
  tier: number;
  evolvesFrom?: Ref;
  health: number | null;
  fromTheStart: boolean;
  era?: number;
}

/** The fields are those of a Hero. */
export interface HeroRow {
  ref: Ref;
  /** Whose it is. On the page of a faction that can be another one: then only this faction can get it, and `sources` says how. */
  faction?: Ref;
  heroClass: string;
  unitClass: Ref;
  /** At level 1, without what the hero wears. */
  health: number;
  traits: Ref[];
  sources: Source[];
}

/**
 * Another technology or building of the same name, for other factions: how many have it, and in which Era. `same`: it does the same. Where there
 * are two, this is the one that more of them have. Absent: nobody else has this name.
 */
export interface ForOthers {
  factions: number;
  era?: number;
  same: boolean;
}

/**
 * GET /api/game/factions/forms: what factions have under the same name, but each in a form of its own, so in another Era or doing something
 * else. For a comparison: `forOthers` of a row counts the others and does not say who they are.
 */
export interface FormsAnswer {
  technologies: Form<TechnologyRow>[];
  buildings: Form<BuildingRow>[];
}

export interface Form<Row> {
  row: Row;
  /** Who has this one. */
  factions: Ref[];
}

export interface TechnologyRow {
  ref: Ref;
  /** Absent: it does not come with an Era, but from a quest for example. */
  era?: number;
  /** The least Science that a player pays for it. Absent: it is not researched, or the game data does not say. */
  lowestPrice?: number;
  opens: Ref[];
  /** The names of what it opens that has no page. */
  opensToo: string[];
  gives: Gift[];
  effects: EffectLine[];
  forOthers?: ForOthers;
  /** Must be known first. */
  requires: Ref[];
  /** A player who has one of these can no longer research it. */
  excludes: Ref[];
  /** The ways to get it beside research. */
  sources: Source[];
}

export interface BuildingRow {
  ref: Ref;
  /** Absent: it does not come with an Era. */
  era?: number;
  /** All of them are paid. */
  costs: Cost[];
  effects: EffectLine[];
  /** Units that come with it, once. */
  givesUnits: { unit: Ref; amount: number }[];
  forOthers?: ForOthers;
  /** Each of these ways lets a City build it. Empty: nothing has to be researched, found or won. */
  sources: Source[];
}

export interface Population {
  ref: Ref;
  text?: Text;
  /** The trait of the same name, which says what they are about. It stands on the page of the same faction. */
  explainedBy?: Ref;
  /** What each one takes every turn in a city of its own faction: Food, or Dust where the people do not eat. Null: not known. */
  eats: { amount: number; of: Ref } | null;
  /** Of each one in a city. */
  effects: EffectLine[];
  /** What it has to work as for some of these effects, such as Artisans. */
  work: string[];
  /** What the empire gets for having so many of them. */
  collection: Step[];
  /** The actions and Districts that make them. */
  madeBy: Ref[];
}

/** Names only: how it ends is not told. */
export interface Story {
  /** The turn on which the first choice is offered; 0 is with the first city. At a speed that is not here the game never asks. */
  starts: { speed: string; turn: number }[];
  /** The steps of a chapter come one after the other. Of the quests in one step only one comes, by the choices of the player. */
  chapters: { number: number; steps: Ref[][] }[];
  sideQuests: Ref[];
}

export interface FactionVersion {
  faction: Ref;
  /** This faction is a version of that one, and not the other way round. */
  isTheOriginal: boolean;
  /** Traits that only the other one has, and those that only this one has. */
  onlyThere: Ref[];
  onlyHere: Ref[];
  /** Only beside the original. */
  units?: UnitsCompared;
}

/** The units of a version against those of the original. The same unit has the same name in both, and a key of its own. */
export interface UnitsCompared {
  different: UnitDifference[];
  onlyHere: Ref[];
  onlyThere: Ref[];
}

export interface Both<Value> {
  here: Value;
  there: Value;
}

/** All that the page of the units says about one, but only what is not the same in both. A null is not known. */
export interface UnitDifference {
  unit: Ref;
  unitClass?: Both<Ref>;
  /** Evolutions from the first form, which is 0. */
  step?: Both<number>;
  health?: Both<number | null>;
  damage?: Both<{ min: number; max: number } | null>;
  defense?: Both<number | null>;
  /** A fraction: 0.05 is 5%. */
  criticalChance?: Both<number | null>;
  movement?: Both<number | null>;
  range?: Both<number>;
  upkeep?: Both<number | null>;
  comes?: Both<{ fromTheStart: boolean; era?: number }>;
  origin?: Both<{ evolvesFrom?: Ref }>;
  /** In the first Era in which both can be had and do not cost the same. */
  costs?: Both<Cost[]>;
  /** Those that the other one lacks. */
  abilities?: Both<Ref[]>;
}

/** GET /api/game/factions/{key} for a faction that players meet in villages. */
export interface MinorFactionAnswer extends ThingWithFiles {
  ref: Ref;
  temper: Temper;
  introduction: Text;
  alliance: Alliance[];
  /** What its Elder does in the Council: in a seat, and as a partner. If he does not come with it, how to get him is not known. */
  elder: { ref: Ref; comesWithIt: boolean; asCouncilor: CouncilEffect; asPartner: CouncilEffect };
  joining: Joining;
  units: UnitRow[];
  heroes: HeroRow[];
  /** What its people open with one of their steps. */
  buildings: BuildingRow[];
  populations: Population[];
  quests: Ref[];
}

export interface CouncilEffect {
  ref: Ref;
  effects: EffectLine[];
}

/** The answer of /api/game/treaties. */
export interface TreatiesAnswer {
  /** By name. */
  treaties: Treaty[];
  /** What makes them cheaper, those for all treaties first. */
  discounts: TreatyDiscount[];
  /** That an empire can have about another one. */
  lowestOpinion: number;
  highestOpinion: number;
}

/** "You" is the empire that proposes it. */
export interface Treaty extends ThingWithFiles {
  ref: Ref;
  text?: Text;
  /** A sentence with the name that some of the game's texts have for it. */
  alsoCalled?: string;
  /** The other empire has to agree. Otherwise it is a declaration. */
  signedByBoth: boolean;
  /** Turns until it ends by itself. Absent: it does not, or `turnsNotKnown`. */
  turns?: number;
  /** The game data says two things about how long it lasts: so many turns, and only a moment. */
  turnsNotKnown: boolean;
  /** It ends a war, and the truce after that has so many turns. */
  truce?: number;
  toPropose: TreatyPrice;
  /** Absent: nobody can revoke it. */
  toRevoke?: TreatyPrice;
  /** What must hold first. */
  conditions: TreatyCondition[];
  /** Any one of them lets you do without the conditions. */
  instead: TreatyCondition[];
  /** What the conditions ask of the two empires can also be the other way round. */
  eitherWay: boolean;
  /** The relations between the two empires that forbid it. */
  notIn: Relation[];
  /** The treaties that it takes the place of. */
  ends: Ref[];
  /** Only those that can be right. */
  effects: EffectLine[];
  /** What it does to public opinion. */
  opinions: OpinionChange[];
  /** What the empire that surrenders pays with it. */
  tribute?: Tribute;
  /** What the game data leaves open or says twice in different ways, in whole sentences. */
  notCertain: string[];
}

export interface OpinionChange {
  /** "theirs": what the other empire thinks of you; "others": what every other empire does; "both": what the two think of each other. */
  whose: "both" | "others" | "theirs";
  /** It comes when somebody revokes the treaty, not when it begins. */
  revoked: boolean;
  /** 1, or how many of them there must have been of late for this change instead of a smaller one. */
  from: number;
  change: number;
  turns: number;
}

/** `base`, and `perPoint` for each point between the two war scores, all of it times the Tidefalls so far plus `tidefallsPlus`. */
export interface Tribute {
  paidIn: Ref;
  base: number;
  perPoint: number;
  tidefallsPlus: number;
  most: number;
}

export interface TreatyDiscount {
  /** What brings it: a councilor, a trait or a status. */
  from: Ref;
  /** 100: they are free. */
  percent: number;
  /** Absent: it does not end by itself. */
  turns?: number;
  /** The treaties that it is for. Empty: all of them. */
  only: Ref[];
}

export type Relation = "Peace" | "Truce" | "War";

/**
 * `base`, and `perOpinion` for each point of your public opinion about the other empire. `lowest` and `highest` are the two ends of that. None of
 * these is the last word where there are `changes`.
 */
export interface TreatyPrice {
  /** The currency. */
  paidIn: Ref;
  base: number;
  perOpinion: number;
  lowest: number;
  highest: number;
  /** After all changes it is never higher. */
  most?: number;
  /** What is not in the numbers yet. */
  changes: TreatyPriceChange[];
}

export interface TreatyPriceChange {
  /** A whole phrase: "twice as much at night". */
  text: string;
  /** The factions that begin with the trait it asks for. */
  factions: Ref[];
}

export interface TreatyCondition {
  /** "you have researched Lamp Lighting" */
  text: string;
  side: "proposer" | "other" | "both";
  /** What it asks for, where that has a page. */
  thing?: Ref;
  /** It is about not having it. */
  mustNot: boolean;
  /** The factions that begin with it. */
  factions: Ref[];
  /** What gives it to others, and to whom. */
  givenBy: { ref: Ref; era?: number; factions: Ref[] }[];
  /** The public opinion that it speaks of is below this. */
  belowOpinion?: number;
  /** It asks for an amount that the game data does not say. */
  amountNotKnown: boolean;
}

/** What it gives to the empire it joins. Its two traits do the same, and only one of them can be had today: they are one entry. */
export interface Alliance {
  /** More than one only where the same effect has several names. */
  traits: Ref[];
  effects: EffectLine[];
}

export interface JoiningPrice {
  way: "assimilation" | "bribe" | "cohabitation" | "rebuilding";
  /** A number, or the rule for it in words. */
  amount: string;
  currency: Ref;
  /** Paid every turn, not once. */
  eachTurn: boolean;
  /** The same rule in numbers. Absent: it is of another form. */
  rises?: Rise;
  /**
   * Each by itself: `times` 0.75 is 25% less, 0 is free. `quest` gives the trait behind it. An empty `onlyFor` means all factions. What a hero
   * does for his army is not here.
   */
  changedBy: { times: number; by: Ref; era?: number; quest?: Ref; onlyFor: Ref[] }[];
}

export interface Joining {
  prices: JoiningPrice[];
  /** In whose cities its people can live. That is not who can win it over. */
  populationFor: Ref[];
  /** The traits that keep its people out. */
  closedBy: Ref[];
}

/** GET /api/game/custom-faction: what a player can put a faction together from. An affinity is named after the faction that has it. */
/**
 * What an affinity closes. `era` and `effects` are there for an effect of an Era. `unless` are traits that open another way to it, and
 * `instead` is what still leads to the same relation with another empire, with the sentence of the game file about when.
 */
export interface Lost {
  thing: Ref;
  era?: number;
  effects: EffectLine[];
  unless: Ref[];
  instead: { treaty: Ref; words: string }[];
}

export interface CustomFactionAnswer {
  /** That a faction may cost. */
  points: number;
  /**
   * By name; a player takes one. `text` is a summary, and the game does not have it for all. `effects` is all that it does, and `brings` are
   * traits that come with it for nothing. `opens` is what only this affinity has, or a few. What others have in another version under the
   * same name is neither there nor in `closes`. `remark` is what its sentences promise and only a trait does, with
   * links to those traits.
   */
  affinities: { faction: Ref; points: number; text?: Text; effects: EffectLine[]; brings: Ref[]; opens: Ref[]; closes: Lost[]; remark?: Text }[];
  /** The Units of a faction. `onlyFor` are the only affinities that can have them, `notFor` those that cannot; both empty: all can. */
  rosters: { ref: Ref; faction: Ref; points: number; onlyFor: Ref[]; notFor: Ref[] }[];
  /** Without a faction a quest gives it, and the game data does not say whether a player can choose it. Those are last. */
  battleAffinities: { trait: FactionTrait; faction?: Ref; points: number }[];
  /** That its Cities can begin with; a player takes one. Those of the major factions come first, each by name. `faction` begins with it. */
  peoples: { ref: Ref; faction?: Ref; points: number; effects: EffectLine[] }[];
  /** That can stand for it, by name. The game data has no price and no effect for one. */
  leaders: { name: string; faction?: Ref }[];
  /** What the game says about the quests of such a faction. */
  noQuests?: Text;
  /** Of traits, in the order of the game. Those for the affinity of one faction come last. */
  groups: { title: string; faction?: Ref; traits: TraitForSale[] }[];
  /** Traits that say how the computer plays the faction. */
  forTheComputer: Ref[];
}

export interface TraitForSale {
  trait: FactionTrait;
  /** Below 0 when it gives points back. */
  points: number;
  /** The factions of the game that begin with it. */
  factions: Ref[];
  /** Other traits that cannot go with it. */
  notWith: Ref[];
  /**
   * Affinities that cannot. "alreadyYours": it brings the same; "later": it cannot start with the technology, but research it in `era`;
   * "ownVersion": the same, but what it researches only has the same name; "never": it cannot even do that; "forbidden": the game data
   * only says no.
   */
  notWithAffinity: { affinity: Ref; why: "alreadyYours" | "later" | "ownVersion" | "never" | "forbidden"; era?: number }[];
  /** The only affinities that can have it. Empty: all can. */
  onlyWith: Ref[];
  /** What nobody with it can build, research or sign for the whole game. `onlyFor` are the few factions that could have it at all. */
  closes: { thing: Ref; onlyFor: Ref[] }[];
  /** What the game's lines say that it closes, and in the game data only the affinities in `closedFor` do. */
  onlySaid: { words: string; closedFor: Ref[] }[];
  /** What the technology that it gives brings, and no line of the trait says. */
  technology?: { unlocks: Ref[]; effects: EffectLine[] };
}
