import type { Brought, Cause, Reach, StatusFacts, ThingAnswer } from "@/game/codexTypes";
import { oneOf } from "@/game/kinds";
import { onWhat } from "@/game/statusWords";
import type { EffectLine, ListKind, Text } from "@/game/types";
import { allOf, turns as inTurns } from "@/game/words";

/** What it is, under its name: "Negative status on a Unit, in battle, for 3 turns". */
export function kindLine({ ref, status, active, ruleOfBattle, points, era, notInTheStandardGame }: ThingAnswer): string {
  const kind = status ? statusInWords(status) : active ? "Active Skill" : ruleOfBattle ? "Rule of battle" : kindInWords(ref.kind);
  return [
    [kind, status && onWhat(status)].filter(Boolean).join(" "),
    status?.turns !== undefined && `for ${inTurns(status.turns)}`,
    points !== undefined && `${points} points in a faction of your own`.replace("-", "−"),
    era !== undefined && `from Era ${era} on`,
    notInTheStandardGame && "not in the standard game",
  ]
    .filter(Boolean)
    .join(", ");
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
    alliesBesideTarget: `${its} beside the target`,
    enemiesBesideTarget: `${others} beside the target`,
    enemiesBesideDefender: "enemy Units beside it",
    // A test with the real game file watches that its text is still this one.
    besideNewTile: "all Units beside the empty Tile it teleports to (the game's text says: only enemy Units)",
  };
  return allOf(whom.map((one) => words[one]));
}

/** "when attacking: on the target; when defending: on enemy Units beside it" */
function onWhom(whom: Reach[], isBad: boolean | undefined, how: "on" | "from"): string {
  const words = (some: Reach[]) => `${how} ${whomItReaches(some, isBad)}`;
  const attacking = whom.filter((one) => one !== "enemiesBesideDefender");
  return attacking.length === whom.length ? words(whom) : `when attacking: ${words(attacking)}; when defending: ${words(["enemiesBesideDefender"])}`;
}

interface HowItComes extends Pick<Cause, "reaches" | "lasts" | "notAlways"> {
  /** Something in the battle can end it before that. */
  endsEarlier?: boolean;
}

/** Below the ability that brings a status: "on the target, for the Battle Round". */
export function howItComes({ reaches, lasts, notAlways, endsEarlier }: HowItComes, isBad?: boolean, how: "on" | "from" = "on"): string {
  return [
    reaches && onWhom(reaches, isBad, how),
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
  if (kind === "resourceDeposit") return "What you get from it";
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
