import type { Brought, Cause, Reach, StatusEnd, StatusFacts, ThingAnswer } from "@/game/codexTypes";
import { oneOf } from "@/game/kinds";
import type { EffectLine, ListKind, Text } from "@/game/types";

const and = new Intl.ListFormat("en-GB");
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });

const turnsInWords = (turns: number) => `${turns} ${turns === 1 ? "turn" : "turns"}`;

const whereItStands: Record<Exclude<StatusFacts["on"], "publicOpinion" | "unit">, string> = {
  army: "on an Army",
  empire: "on an Empire",
  haven: "on a Haven",
  hero: "on a Hero",
  observatory: "on an Observatory",
  population: "on a Population",
  settlement: "on a City or Camp",
  territory: "on a Territory",
};

/** What a status stands on: "on a Unit, in battle". Of a reason of public opinion the kind says it. */
export function onWhat({ on, inBattle }: StatusFacts): string | undefined {
  if (on === "publicOpinion") return undefined;
  if (on === "unit") return inBattle ? "on a Unit, in battle" : "on a Unit, on the map";
  return whereItStands[on];
}

/** The line above the name: "Negative status · on a Unit, in battle". */
export function kindLine({ ref, status, active, ruleOfBattle, points, era, notInTheStandardGame }: ThingAnswer): string {
  return [
    status ? statusInWords(status) : active ? "Active Skill" : ruleOfBattle ? "Rule of battle" : kindInWords(ref.kind),
    status && onWhat(status),
    status?.turns !== undefined && turnsInWords(status.turns),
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

const reaches: Record<Reach, string> = {
  itself: "itself",
  allies: "all friends",
  enemies: "all enemies",
  alliesBesideIt: "adjacent friends",
  enemiesBesideIt: "adjacent enemies",
  attacker: "the attacker",
  target: "the target",
  alliesOfTarget: "all friends of the target",
  enemiesOfTarget: "all enemies of the target",
  alliesBesideTarget: "the target's friends beside it",
  enemiesBesideTarget: "the target's enemies beside it",
};

/** "the target and adjacent enemies". */
export const whomItReaches = (whom: Reach[]) => and.format(whom.map((one) => reaches[one]));

/** Below the ability that brings a status: "on the target, for the Battle Round". */
export function howItComes({ reaches, lasts, notAlways }: Pick<Cause, "reaches" | "lasts" | "notAlways">, how: "on" | "from" = "on"): string {
  return [
    reaches && `${how} ${whomItReaches(reaches)}`,
    lasts && (lasts === "round" ? "for the Battle Round" : "until the Battle ends"),
    notAlways && "not always",
  ]
    .filter(Boolean)
    .join(", ");
}

/** What has to be so for a quest, an event, a treaty or an action to bring it: "“Loot”, 3 turns". Empty: nothing. */
export function onlyWhen({ answer, stance, when, turns, notAlways }: Cause, usualTurns: number | undefined): string {
  return [
    answer && `“${answer}”`,
    stance && `in the stance ${stance}`,
    when && `when ${when}`,
    turns !== undefined && turns !== usualTurns && turnsInWords(turns),
    notAlways && "not always",
  ]
    .filter(Boolean)
    .join(", ");
}

/** Several answers of one event can bring the same. */
export const anyOf = (notes: string[]) => or.format(notes);

/** When a status ends, from what brings it and from its own rules. */
export function howItEnds({ status, broughtBy = [] }: ThingAnswer): string[] {
  if (!status) return [];
  const { turns, forGood, ends = [], inBattle } = status;
  const usual = inBattle ? endOfBattle(broughtBy) : forGood ? "It stays until something takes it away." : undefined;
  const isKnown = usual || ends.length > 0 || turns !== undefined || broughtBy.some((cause) => cause.turns !== undefined);
  return [usual, ...ends.map((end) => endInWords(end, !!usual)), !isKnown && "How long it stays: Not known."].filter(
    (words) => typeof words === "string",
  );
}

/** Where a few of the causes differ from the others, their names are said. */
function endOfBattle(causes: Cause[]): string | undefined {
  const [forRound, forBattle] = (["round", "battle"] as const).map((lasts) => [
    ...new Set(causes.filter((cause) => cause.lasts === lasts).map(({ by }) => by.name)),
  ]);
  if (forRound.length === 0 && forBattle.length === 0) return undefined;
  if (forBattle.length === 0) return "It ends with the Battle Round.";
  if (forRound.length === 0) return "It stays until the Battle ends or something takes it away.";
  if (forBattle.length <= Math.min(3, forRound.length)) return `It ends with the Battle Round (${or.format(forBattle)}: with the Battle).`;
  if (forRound.length <= 3) return `It ends with the Battle (${or.format(forRound)}: with the Battle Round).`;
  return "It ends with the Battle Round or with the Battle: that depends on what brings it.";
}

function endInWords({ when, onlyIf, on }: StatusEnd, isAlso: boolean): string {
  const condition = onlyIf.length > 0 ? `, if ${and.format(onlyIf)}` : "";
  const also = isAlso ? " also" : "";
  return on === "itself" ? `It${also} ends ${when}${condition}.` : `It${also} ends for ${reaches[on]} ${when}${condition}.`;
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

const inWords = (text: Text) => text.map((piece) => piece.text ?? "").join("").replace(/\s+/g, " ").trim();

/** Whether a text has the same words as these lines. */
export const saysTheSame = (text: Text, lines: Pick<EffectLine, "text">[]) =>
  inWords(text) === inWords(lines.flatMap((line) => [...line.text, { text: " " }]));
