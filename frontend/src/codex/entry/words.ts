import type { Brought, Cause, Reach, StatusEnd, StatusFacts, ThingAnswer } from "@/game/codexTypes";
import { oneOf } from "@/game/kinds";
import { onWhat } from "@/game/statusWords";
import type { EffectLine, ListKind, Text } from "@/game/types";
import { allOf, anyOf, turns as inTurns } from "@/game/words";

/** The line above the name: "Negative status · on a Unit, in battle". */
export function kindLine({ ref, status, active, ruleOfBattle, points, era, notInTheStandardGame }: ThingAnswer): string {
  return [
    status ? statusInWords(status) : active ? "Active Skill" : ruleOfBattle ? "Rule of battle" : kindInWords(ref.kind),
    status && onWhat(status),
    status?.turns !== undefined && inTurns(status.turns),
    points !== undefined && `${points} points`.replace("-", "−"),
    era !== undefined && `Era ${era}`,
    notInTheStandardGame && "not in the standard game",
  ]
    .filter(Boolean)
    .join(" · ");
}

function statusInWords({ on, good }: StatusFacts): string {
  if (on === "publicOpinion") return oneOf("publicOpinion");
  return good ? "Status" : "Negative status";
}

/** An ability without a use of its own always works. The game calls that a Passive Skill. */
function kindInWords(kind: ListKind): string {
  if (kind === "ability") return "Passive Skill";
  return kind === "term" ? "Word of the game" : oneOf(kind);
}

/** "A Hero's skill", "An Ability". */
export function aThingOf(kind: ListKind): string {
  if (kind === "equipment") return "A piece of equipment";
  return `${/^[AEIO]/.test(oneOf(kind)) ? "An" : "A"} ${oneOf(kind)}`;
}

/**
 * "the target and enemy Units beside the attacker".
 *
 * @param isBad of the status that it is about. The game counts from the side of the target: "its allies" are the enemies of whoever puts a
 *              bad status on it, and with a good one they are his own Units. Undefined: not known here
 */
export function whomItReaches(whom: Reach[], isBad?: boolean): string {
  const [its, others] =
    isBad === undefined ? ["Units of its army", "Units of the other army"] : isBad ? ["enemy Units", "friendly Units"] : ["friendly Units", "enemy Units"];
  // Behind "the target", "beside it" would be beside the target.
  const besideIt = whom.includes("target") ? "beside the attacker" : "beside it";
  const besideBoth = whom.includes("alliesBesideTarget") && whom.includes("enemiesBesideTarget");
  const words: Record<Reach, string> = {
    itself: "itself",
    allies: "all friendly Units",
    enemies: "all enemy Units",
    alliesBesideIt: `friendly Units ${besideIt}`,
    enemiesBesideIt: `enemy Units ${besideIt}`,
    attacker: "the attacker",
    target: "the target",
    alliesOfTarget: `all ${its}`,
    enemiesOfTarget: `all ${others}`,
    alliesBesideTarget: besideBoth ? "Units beside the target" : `${its} beside the target`,
    enemiesBesideTarget: besideBoth ? "Units beside the target" : `${others} beside the target`,
  };
  return allOf([...new Set(whom.map((one) => words[one]))]);
}

interface HowItComes extends Pick<Cause, "reaches" | "lasts" | "notAlways"> {
  /** Something in the battle can end it before that. */
  endsEarlier?: boolean;
}

/** Below the ability that brings a status: "on the target, for the Battle Round". */
export function howItComes({ reaches, lasts, notAlways, endsEarlier }: HowItComes, isBad?: boolean, how: "on" | "from" = "on"): string {
  return [
    reaches && `${how} ${whomItReaches(reaches, isBad)}`,
    lasts && `${endsEarlier ? "at most " : ""}${lasts === "round" ? "for the Battle Round" : "until the Battle ends"}`,
    notAlways && "not always",
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * What has to be so for a quest, an event, a trait or an action to bring it: "“Loot”, 3 turns", and of a trait who has it. Empty: nothing.
 * How long a status stays is only worth a word where the status itself says something else.
 */
export function onlyWhen({ answer, stance, when, turns, forGood, notAlways, who = [] }: Cause, status: StatusFacts | undefined): string {
  return [
    answer && `“${answer}”`,
    stance && `in the stance ${stance}`,
    when && `when ${when}`,
    ...who.map(({ name }) => name),
    turns !== undefined && turns !== status?.turns && inTurns(turns),
    forGood && status && !status.forGood && "until something takes it away",
    notAlways && "not always",
  ]
    .filter(Boolean)
    .join(", ");
}

/** The game takes it away after the enemy has had a turn, whatever has brought it. */
export const endsAfterTheEnemy = ({ ends = [] }: Pick<StatusFacts, "ends">): boolean =>
  ends.some(({ on, when, onlyIf }) => on === "itself" && when === "at the end of the round" && `${onlyIf}` === "it is not the turn of this Unit's empire");

/** Whoever hits a Unit with it uses it up. */
const endsWithAHit = ({ on, when }: StatusEnd) => on === "target" && when === "after the hit";

/** When a status ends, from what brings it and from its own rules. Of the other rules the game's own lines tell: "When moving: Removes Heavy Strike". */
export function howItEnds({ status, broughtBy = [] }: ThingAnswer): string[] {
  if (!status) return [];
  const { turns, forGood, ends = [], inBattle } = status;
  if (endsAfterTheEnemy(status)) return ["It ends at the end of the enemy's next Battle Round."];
  const usual = inBattle ? endOfBattle(broughtBy, ends) : forGood ? "It stays until something takes it away." : undefined;
  if (usual) return [usual];
  const isKnown = ends.length > 0 || turns !== undefined || broughtBy.some((cause) => cause.forGood || cause.turns !== undefined);
  return isKnown ? [] : ["How long it stays: Not known."];
}

/** Where a few of the causes differ from the others, their names are said. */
function endOfBattle(causes: Cause[], ends: StatusEnd[]): string | undefined {
  const [forRound, forBattle] = (["round", "battle"] as const).map((lasts) => [
    ...new Set(causes.filter((cause) => cause.lasts === lasts).map(({ by }) => by.name)),
  ]);
  if (forRound.length === 0 && forBattle.length === 0) return undefined;
  const isLatest = ends.length > 0 && causes.every(({ lasts }) => lasts);
  const earlier = ends.some(endsWithAHit) ? ", or earlier with a hit that uses it" : isLatest ? " at the latest" : "";
  if (forBattle.length === 0) return `It ends with the Battle Round${earlier}.`;
  if (forRound.length === 0) return earlier ? `It ends with the Battle${earlier}.` : "It stays until the Battle ends or something takes it away.";
  if (forBattle.length <= Math.min(3, forRound.length)) return `It ends with the Battle Round (${anyOf(forBattle)}: with the Battle)${earlier}.`;
  if (forRound.length <= 3) return `It ends with the Battle (${anyOf(forRound)}: with the Battle Round)${earlier}.`;
  return "It ends with the Battle Round or with the Battle: that depends on what brings it.";
}

const bringing: Partial<Record<ListKind, string>> = {
  action: "What opens it",
  constructionAction: "What opens it",
  factionAction: "What opens it",
  notable: "What brings this Notable",
  trait: "What gives it",
};
export const whatBringsIt = (kind: ListKind) => bringing[kind] ?? "What brings it";

export function whatItBrings(kind: ListKind, brings: Brought[]): string {
  if (kind === "notable") return "In your Council";
  if (kind === "population" || kind === "eraEffect") return "What it opens";
  if (brings.every(({ ref }) => ref.kind === "status")) return brings.length === 1 ? "The status it brings" : "The statuses it brings";
  return "What it brings";
}

/** Why nothing stands there that `gives` it, or `has` it. */
export const originInWords = (origin: NonNullable<ThingAnswer["origin"]>, how: "gives" | "has") =>
  origin === "nothing"
    ? `Nothing in the game's files ${how} it. Either the game sets it itself, or it is not used.`
    : "Not known. Something in the game's files names it, and they do not say how a player comes by it.";

/** The same in one line, of something that only stands beside the thing of the page. */
export const whyNobodyHasIt = (origin: NonNullable<ThingAnswer["origin"]>) =>
  origin === "nothing" ? "Nothing in the game's files gives it." : "Who has it: Not known.";

const inWords = (text: Text) => text.map((piece) => piece.text ?? "").join("").replace(/\s+/g, " ").trim();

/** Whether a text has the same words as these lines. */
export const saysTheSame = (text: Text, lines: Pick<EffectLine, "text">[]) =>
  inWords(text) === inWords(lines.flatMap((line) => [...line.text, { text: " " }]));
