import type { Text, YieldKind } from "./types";

/* What a line of the game helps with: "I am short of Dust, what gives me some?" The same rule for every page. */

/** What a City can be short of. */
export const yieldsToChoose: YieldKind[] = ["dust", "food", "industry", "science", "influence", "approval"];

export const nameOfYield = (kind: YieldKind) => kind[0].toUpperCase() + kind.slice(1);

/** The picture of each in the game's lines. */
const pictures: Record<YieldKind, string> = {
  approval: "PublicOrderColored",
  dust: "DustColored",
  food: "FoodColored",
  fortification: "FortificationColored",
  industry: "IndustryColored",
  influence: "CultureColored",
  science: "ScienceColored",
};

export const pictureOf = (kind: YieldKind) => pictures[kind];

/** "+6 Dust", "−5 Approval", as the game writes it. */
export const amountAsText = (of: YieldKind, amount: number): Text => [
  { text: `${amount < 0 ? "−" : "+"}${Math.abs(amount).toLocaleString("en")} ` },
  { text: ` ${nameOfYield(of)}`, icon: pictures[of] },
];

/** A number with its sign, or a formula: "+20 ", "-25% ", "+(6 × level) ". */
const amount = /^\s*[+-](\(.*\)|[\d.,]+%?)\s*$/;
/** The name of a yield, and after it at most when or where: not "Dust reward from Raze". */
const name = /^\s*\S*\s*(?<when>\b(for|if|in|on|per)\b.*)?$/;
/** After the name it is a price or a use. Less of it helps, more does not. */
const isSpent = /\b(cost|consumption|upkeep)\b/i;

/**
 * What the number at the start of a line counts: Dust in "+2 Dust on Farms", six yields in "+100% Food Industry Dust …".
 * Empty: something else, such as Experience.
 */
export function yieldsIn([first, ...rest]: Text): YieldKind[] {
  if (!amount.test(first?.text ?? "")) return [];
  const found: YieldKind[] = [];
  for (const { icon, text = "" } of rest) {
    const kind = yieldsToChoose.find((one) => pictures[one] === icon);
    const words = name.exec(text);
    if (!kind || (!words && !isSpent.test(text))) break;
    found.push(kind);
    // Another yield behind this says where, and not what.
    if (!words || words.groups?.when) break;
  }
  return found;
}

/** What a line adds, what it only saves, "-25% Food consumption", and what it takes away or makes dearer. That helps with nothing. */
export function helpOf(line: Text): { gives: YieldKind[]; saves: YieldKind[]; takes: YieldKind[] } {
  const isLess = (line[0]?.text ?? "").trimStart().startsWith("-");
  const isPrice = line.some((piece) => isSpent.test(piece.text ?? ""));
  return {
    gives: !isLess && !isPrice ? yieldsIn(line) : [],
    saves: isLess && isPrice ? yieldsIn(line) : [],
    takes: isLess !== isPrice ? yieldsIn(line) : [],
  };
}

/** The player is short of this yield, and the line gives some or saves some. */
export function isHelping(line: Text, kind: YieldKind | undefined): boolean {
  const { gives, saves } = helpOf(line);
  return kind !== undefined && [...gives, ...saves].includes(kind);
}
