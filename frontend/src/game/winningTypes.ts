/** The answer for Winning. The rules at the top of types.ts hold here too. */
import type { JoiningPrice } from "./factionTypes";
import type { Gift } from "./technologyTypes";
import type { EffectLine, Ref, Text } from "./types";

/**
 * GET /api/game/winning: every way to win a game with the standard options, and the difficulties and speeds that change the way there.
 * All turns are for Normal speed, unless a field says something else.
 */
export interface WinningAnswer {
  /** The event in which an empire chooses its path. Null: not known. */
  reckoning: Reckoning | null;
  /** How long everything that a path asks for has to be held. */
  turnsToHold: number | null;
  paths: VictoryPath[];
  otherWays: OtherWay[];
  /** The treaty that lets partners win together. */
  sharedVictory?: Ref;
  /** The usual type of map first. */
  maps: MapType[];
  /** By Tidefall, then by name. */
  deeds: Deed[];
  /** From the easiest to the hardest. */
  difficulties: Difficulty[];
  /** From the fastest to the slowest. */
  speeds: Speed[];
  /** Some prices that are the same at every speed. What everybody pays comes first. */
  fixedPrices: FixedPrice[];
}

export interface Reckoning {
  /** Its name. */
  event: string;
  /** It comes after this Tidefall. */
  tidefall: number;
  /** What an empire on the same path thinks of you from then on. */
  onYourPath: EffectLine[];
  onAnother: EffectLine[];
}

export interface VictoryPath {
  ref: Ref;
  text?: Text;
  conditions: Condition[];
  /** Only as long as the empire follows the path. `opens` is what can be built with it. */
  gives: { ref: Ref; effects: EffectLine[]; opens: Ref[] }[];
  /** More traits that stand for the path. Somebody gets one with the right answer in a quest, and it stays. */
  fromQuests: QuestTrait[];
}

export interface QuestTrait {
  trait: Ref;
  quest: Ref;
  /** Who can get the quest. Null: it comes to whoever plays. */
  factions: Ref[] | null;
  /** A faction that the player puts together can get it, too. */
  customFaction: boolean;
}

export interface Condition {
  ref: Ref;
  /** What it asks for. With `byMap` only the words in front of the number. */
  text: Text | null;
  /** The number depends on the map. `unit` are the words behind it. A rule that is null: the number is not known. */
  byMap?: { rule: ByMapRule | null; unit: Text };
  /** Those that count, when it asks for technologies. */
  technologies: Ref[];
  /** What has to be built. The price is for all of them, and null when the price of one is not a single number. */
  monument?: { building: Ref; count: number; price: { amount: number; currency: Ref }[] | null };
  /** When it asks for Villages. */
  pacifying?: {
    /** The factions to which this way is shut. */
    cannotParley: Ref[];
    cannotBribe: Ref[];
    /** Whoever has destroyed a Village can rebuild it, which pacifies it too. No faction is shut out of that. */
    rebuilding: boolean;
    /** What only one faction can have. */
    cheaper: { way: "bribe" | "rebuilding"; change: JoiningPrice["changedBy"][number] }[];
  };
}

/** √ Territories of the map × (share ÷ (plus + √ major empires) + always). How the game rounds it is not known, so always print "about". */
export interface ByMapRule {
  share: number;
  plus: number;
  always: number;
}

/** It has no page of its own. `atTheLastTurn`: it is decided when the turns of the game are over. */
export interface OtherWay {
  key: string;
  name: string;
  text?: Text;
  atTheLastTurn: boolean;
}

/** Each Tidefall comes in any turn between the two. */
export interface MapType {
  name: string;
  tidefalls: { from: number; to: number }[] | null;
}

/** Only the first empire that does it gets something for it. */
export interface Deed {
  ref: Ref;
  text: Text | null;
  /** It belongs to the time of this one, 1 for the first. */
  tidefall: number;
  effects: EffectLine[];
  /** With these, more minor factions can join. */
  protectorateSlots?: number;
  heroes?: Gift["heroes"];
}

/** What the computer players may do, and the bonuses. */
export interface Difficulty {
  key: string;
  name: string;
  /** The game's own sentence. */
  text?: Text;
  /** They keep peace with the players: until this turn, or without it for the whole game. Absent: nothing holds them to it. */
  peace?: { untilTurn?: number };
  /** The first turn in which one plans a war, the same at every speed. Absent: never. */
  warFromTurn?: number;
  /** So many more than the player with the fewest has. Absent: no limit. */
  technologies?: number;
  territories?: number;
  /** How many they want: 0.5 is half as many as usual. */
  armies: number;
  /** They know of armies that they cannot see. */
  seesAll: boolean;
  /** What each of their Cities makes more or less. Absent: as usual. */
  cities: { industryAndDust?: More; science?: More; influence?: More; food?: More; approval?: More };
  /** So many percent less for Units, Districts and most Improvements. */
  lessIndustry?: number;
  /** The same for Foundations. */
  lessInfluence?: number;
  /** Absent: they get nothing. */
  yourUnits?: UnitBonus;
  theirUnits?: UnitBonus;
  /** So many percent less Dust for each unit, and so many more after each Tidefall. */
  lessUpkeep?: { percent: number; eachTidefall: number };
}

/** In percent, and below 0 when it is less. */
export interface More {
  /** The percentages hold up to so many Territories, and are half with twice as many. Absent: their number changes nothing. */
  upToTerritories?: number;
  /** Some of the Eras, enough to see how it grows. They are the same ones everywhere. */
  eras: { era: number; percent: number }[];
}

/** In percent, and below 0 when they get weaker. */
export interface UnitBonus {
  damage: number;
  health: number;
  experience?: number;
  /** So much more after each of them. */
  eachTidefall?: { damage: number; health: number; experience?: number };
}

/** The numbers with a decimal point are factors on what holds at Normal speed. */
export interface Speed {
  key: string;
  name: string;
  lastTurn: number;
  /** The last turn in the game's own text, where that says another one. */
  describedTurn?: number;
  /** Most prices. */
  prices: number;
  /** The turn of each Tidefall. */
  tidefalls: number;
  /** The turns for which a path's goals have to be held. */
  hold: number;
  /** The turns that a status lasts. */
  statuses: number;
  /** An empire that has lost its Capital, or its last army before its first City, is out of the game after so many turns. */
  turnsWithoutCapital: number;
  /** The same for one that has no Dust and still loses some. */
  turnsWithoutDust: number;
}

export interface FixedPrice {
  /** A sentence that says how much it is. */
  words: string;
  /** Only they pay it. Empty: everybody does. */
  factions: Ref[];
}
