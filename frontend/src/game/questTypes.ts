/** The answers for the quests. The rules at the top of types.ts hold here too. */
import type { EffectLine, Heading, Ref, Text, ThingWithFiles } from "./types";

/** GET /api/game/quests: the way in. */
export interface QuestsAnswer {
  /** By the name of the faction. The numbers leave out the roads after a failure. `begins`: the answers of the first step. */
  stories: { faction: Ref; chapters: number; quests: number; choices: number; begins: QuestAnswerOption[] }[];
  /** What belongs to no story: from an awakening, a Curiosity, a Hero of the world or a village. By name. */
  others: QuestRow[];
}

/** A quest as a row says it. Every part means the same as in `QuestAnswer`. Its tasks have no `story`: that is only in the quest itself. */
export interface QuestRow {
  ref: Ref;
  group: QuestGroup;
  place?: QuestPlace;
  factions: Ref[] | null;
  customFaction?: true;
  minorFaction?: Ref;
  comes?: QuestWait;
  endsWhen: { failed: boolean; text: string }[];
  answers: QuestAnswerOption[];
}

/**
 * GET /api/game/quests/{key}: everything of one quest, the talk included. Every quest with a name opens, also one that no player can reach.
 */
export interface QuestAnswer extends ThingWithFiles {
  ref: Ref;
  heading: Heading;
  /** False: no player can reach this quest any more. It then has no `group` and no `place`. */
  reachable: boolean;
  group?: QuestGroup;
  /** What the game says about its chapter, or about the quest itself. */
  text?: Text;
  /** In the story of a faction. */
  place?: QuestPlace;
  /**
   * Who can get it, without those whom all its tasks rule out. Null: it comes to whoever plays, as long as it is `reachable`. Empty, with
   * `customFaction`: only a faction of the player's own.
   */
  factions: Ref[] | null;
  /** A faction that the player puts together can get it, too. */
  customFaction?: true;
  /** The minor faction that gives it, where only one does. */
  minorFaction?: Ref;
  /** What it waits for. Absent: it comes as soon as the quest before it is done. */
  comes?: QuestWait;
  /** What somebody says when the buttons appear: one page, or two where the last one is very short. Empty: the quest asks nothing. */
  question: TalkPage[];
  /** One without a `word` when the quest asks nothing. */
  answers: QuestAnswerOption[];
  /** The first quest that every road leads through, whatever the player answers. */
  meets?: QuestStop;
  /** What ends it whatever the task is. `failed: false`: it is only cancelled. */
  endsWhen: { failed: boolean; text: string }[];
  /** The talk before the answer. */
  opening: TalkPage[];
  talks: Talk[];
}

/** `village` comes from a Parley, `hero` from a Hero of the world, and `afterFailure` only to those who failed in a story. */
export type QuestGroup = "story" | "afterFailure" | "awakening" | "curiosity" | "hero" | "village" | "tutorial";

/** Where a quest stands in a story. Several quests can have the same chapter and step: then `after` or the name tells them apart. */
export interface QuestPlace {
  faction: Ref;
  chapter: number;
  /** Counted on the road that leads to it, from 1 in each chapter. */
  step: number;
  /** The words on the buttons that lead onto its road: "after Trust". Empty as long as there is only one road. */
  after: string[];
  /** It stands on a road that only a failure opens. */
  afterFailure?: true;
}

/** Where something leads. Without a place it is no quest of a story. */
export interface QuestStop {
  quest: Ref;
  place?: QuestPlace;
}

/** All of it must hold. `when`: "after the first Tidefall", "if you have a boat". */
export interface QuestWait {
  fromTurn?: number;
  /** Of a quest in a story: not before so many turns after that chapter began. `quest` is its first one. */
  afterChapter?: { turns: number; chapter: number; quest: Ref };
  /**
   * Of an event: after some other events it cannot come for a while. It depends on the other event whether that is `least` turns, which can be 0,
   * or `most`, or something between.
   */
  afterAnother?: { least: number; most: number };
  when?: string;
}

export interface QuestAnswerOption {
  /** On the button. */
  word?: string;
  /** The game picks one of them when the quest begins. The way out, for when no other is possible, stands last. */
  tasks: QuestTask[];
  /** Nothing is drawn: what the player has or did decides, and never are two of the tasks possible at once. Those that are `instead` stand apart. */
  decided?: true;
  /** What the answer brings. Absent: it depends on the task, and each task has its own `gives`. */
  gives?: Outcomes;
}

export interface QuestTask {
  /** What counts, in the words of the game's own window. Null: with `atOnce` there is nothing to do; otherwise the file does not say it. */
  objective: Text | null;
  /** Nothing to do: the answer decides at once, or the quest goes on by itself. */
  atOnce?: true;
  /**
   * The same task with a higher number for those who have more already, the lowest first. The objective has the lowest. Empty: only one number.
   * `turns`: how long it has to hold.
   */
  numbers: { number: number; turns?: number }[];
  /** What the story says about it. "…" stands for a name that only the running game knows. */
  story?: Text;
  /** The action that the task asks for. Its price is in the answer for the factions. */
  action?: Ref;
  price: QuestPrice[];
  /** The game picks this task only so: "with 15 to 23 Battles Won", "if it is dark". One of them is enough. Empty: it can always come. */
  when: string[];
  /** The same where `when` is empty, about places on the map and others. Both empty: it can always come. */
  needs: string[];
  /** Where it is possible, the game picks it at least twice as often as any other. How often it is, nobody can say. */
  mostOften?: true;
  /** What the Territory is like that the game marks for it, behind "The Territory is". Absent: it is about none, or the file does not say it. */
  territory?: string;
  /**
   * It is the way out: `noPlace`: the game found no place on the map for the others; `otherwise`: what the others ask for in `when` does not
   * hold. Absent also for a way out where a note of the game to itself decides.
   */
  instead?: "noPlace" | "otherwise";
  /** Nothing comes after it. In a story: with this task it ends here. */
  last?: true;
  leadsTo?: QuestStop;
  /** What comes for those who fail. */
  ifItFails?: QuestStop;
  /** What makes it fail, where the file says it. */
  failsWhen: string[];
  /** It gives a trait only to those who have it already, so nobody gets it: a slip of the game, as it seems. */
  slip?: true;
  /** Only where it depends on the task. */
  gives?: Outcomes;
}

/** Without `of`, the file does not name it, such as units that the game picks. */
export interface QuestPrice {
  what: "money" | "influence" | "resource" | "units" | "hero" | "equipment";
  of?: Ref;
  amount?: QuestAmount;
}

/** One of `value`, `by` and `rule`. What is taken away has a minus. */
export interface QuestAmount {
  value?: number;
  /** The value is a share: 50 is one half. */
  percent?: true;
  /** One value for each Era or number of Tidefalls so far, the first one for `from`. `lastHolds`: the last one stays from then on. */
  by?: { count: "era" | "tidefalls"; from: number; values: number[]; lastHolds?: true };
  /** In words. */
  rule?: string;
}

/** `notShown`: this happens as well, and the game does not show it. */
export interface Outcomes {
  shown: Outcome[];
  notShown: Outcome[];
}

/**
 * One thing that an answer brings.
 *
 * | sort | what stands where |
 * | --- | --- |
 * | `amount` | `things` is the currency or the resource |
 * | `population` | `things` is the kind; empty: not known which one |
 * | `status`, `statusEnds` | one thing or one name, or neither: then only its lines |
 * | `empireEffect` | only lines |
 * | `priceChange` | `amount` in percent; the lines say of what |
 * | `equipment` | one, or several with `oneOf` |
 * | `unlock` | something that can be built or done from now on |
 * | `councilSeat`, `stance`, `leader` | `names` |
 * | `pacification` | the minor faction that gives the quest |
 * | `army` | its units, as often as they are in it, and `more` that the game picks |
 * | `enemyArmy` | the same. The game sends it against the player, so it is a loss |
 * | `otherArmy` | the same. It is not the player's: it appears, and the file does not say that it attacks. No `gain` |
 * | `unitJoins` | nothing: it is one unit of a minor faction, and the file does not say which |
 * | `unitAbility`, `unitAbilityEnds` | `where` is the class of units, if not all have it |
 * | `heroJoins` | the Hero |
 * | `notableLost` | without things and names, `where` says who |
 * | `health` | with `percent` a share of the whole, otherwise points |
 */
export interface Outcome {
  sort: OutcomeSort;
  things: Ref[];
  /** Of what has no page. Without things and names the file has no word for it. */
  names: string[];
  /** Only one of the things, by chance. */
  oneOf?: true;
  amount?: QuestAmount;
  /** Of a Hero who joins, or of those who come with an army. */
  level?: QuestAmount;
  /** Units of the army that the game picks itself. */
  more?: number;
  /** The factions for which it changes nothing, good or bad: Food for the Last Lords, or a Technology that is closed to them. */
  noUseFor?: Ref[];
  /** The one class of Heroes that can wear an item, by the key of the item. Absent for what every Hero can wear. */
  wornOnlyBy?: Record<string, string>;
  /**
   * Whom or what it reaches, in words. Absent: the whole empire. An army only appears there: `army` is the player's own also when this is
   * "the empire chosen by the quest".
   */
  where?: string;
  turns?: number;
  /** It never ends. */
  forGood?: true;
  /** True for a gain, false for a loss. Absent: the file does not tell, so no colour. Never look at a sign instead. */
  gain?: boolean;
  /** Some lines are good and some are bad. `gain` is then about the thing as a whole, or absent, and the lines have no colour of their own. */
  mixed?: true;
  /**
   * What it does: all of it where the thing has no page (a Notable, an effect without a name), otherwise the first three lines and every loss after
   * them.
   */
  does: EffectLine[];
  /** How many lines are not here. None of them is a loss. */
  moreLines?: number;
  /** What the game says about it, where it has no lines. Of a trait that only opens something: what it says about that. */
  text?: Text;
  /** What a trait opens, as far as no other outcome of the same answer names it. */
  opens: Ref[];
  /** The way to win that a trait stands for. Whether it counts for winning is not known. */
  counts?: Ref;
  onlyIf?: OutcomeCondition;
  /** It comes when the task begins, not at its end. */
  atStart?: true;
}

export interface OutcomeCondition {
  /** Stands after "if". Absent: what it asks for has no name in the game, and only `had` says something. */
  text?: string;
  /** The same condition as factions: only they or, with `not`, all others. Empty: it is about something else or about more, so print the text. */
  factions: Ref[];
  not?: true;
  /** It asks for something that this very answer gives: true: "If you already have it", false: "If you do not have it yet". */
  had?: boolean;
}

export type OutcomeSort =
  | "amount"
  | "army"
  | "councilSeat"
  | "councilorLost"
  | "empireEffect"
  | "equipment"
  | "experience"
  | "health"
  | "heroJoins"
  | "heroLevel"
  | "heroTrait"
  | "leader"
  | "notableJoins"
  | "notableLost"
  | "enemyArmy"
  | "otherArmy"
  | "pacification"
  | "population"
  | "priceChange"
  | "settlement"
  | "stance"
  | "status"
  | "statusEnds"
  | "technology"
  | "tileSterile"
  | "trait"
  | "unitAbility"
  | "unitAbilityEnds"
  | "unitDies"
  | "unitJoins"
  | "unlock"
  | "vision";

/** What is said around the tasks of one answer. Both are places in the lists, from 0. One task can have several talks, of which one is heard. */
export interface Talk {
  answer: number;
  tasks: number[];
  /** When the task is given. */
  before: TalkPage[];
  /** When it is done. */
  after: TalkPage[];
}

export interface TalkPage {
  /** `name` is absent where it depends on the game that is played. A `person` always has one. */
  by: { role: SpeakerRole; name?: string };
  /** "…" stands for a name that only the running game knows. */
  text: Text;
  /** Only those who play one of these factions see it. Empty: everybody. */
  onlyFor: Ref[];
  /** Those who play one of these do not see it. */
  notFor: Ref[];
  /** Only when an empire in the same game plays this faction. `other`: the player's own does not count. Empty: in every game. */
  onlyWith: { faction: Ref; other?: true }[];
  /**
   * What else must hold. The words stand after "only": there can be more that the game does not name. Without them it waits for something of which
   * nothing can be said, but not everybody sees it.
   */
  onlyIf?: { text?: string };
  /** The places, from 0, of other pages of the same talk. Of all these only one is seen. */
  insteadOf: number[];
}

/** `leader` is the one whom the player plays, and `advisor` speaks to the player for the own faction. */
export type SpeakerRole =
  | "narrator"
  | "leader"
  | "advisor"
  | "minorFaction"
  | "hero"
  | "startingHero"
  | "notable"
  | "councilor"
  | "person";

/** GET /api/game/quests/stories/{faction}: the map of a story, with all that its rows print, and without the talk. */
export interface QuestStoryAnswer {
  faction: Ref;
  /** When the first quest comes. At a speed that is not here the game never asks. */
  starts: { speed: string; turn: number }[];
  /** How many chapters and quests it has on all roads together, without those after a failure, and in how many quests one answers. */
  chapters: number;
  quests: number;
  choices: number;
  steps: QuestStep[];
  /** The roads that only those see who fail. `of` is the quest that was not done. */
  afterFailure: { of: QuestStop; steps: QuestStep[] }[];
}

export interface QuestStep {
  quest: Ref;
  place: QuestPlace;
  /** The story can also pass it by, and no answer decides that. */
  canBeSkipped?: true;
  comes?: QuestWait;
  /** The tasks have no `story`: that is only in the quest itself. */
  answers: QuestAnswerOption[];
  /** The roads that part here. The next step in the same list is where they meet again; without a next one they never do. */
  roads: QuestRoad[];
}

/** `after`: the answers that lead onto it. No steps: it leads at once to where the roads meet or, where they never do, the story ends there. */
export interface QuestRoad {
  after: string[];
  steps: QuestStep[];
}
