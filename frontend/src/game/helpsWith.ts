import type { Change, EffectLine, Text, YieldKind } from "./types";

/* What a line of the game helps with: "I am short of Dust, what gives me some?" */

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

/** What a line says of these: the yield that it gives, saves or takes. Empty: it is about something else, such as Experience. */
export const yieldsIn = ({ change }: EffectLine): YieldKind[] => change?.of ?? [];

/** What a line does for who is short of a yield. The backend has read it from the words, for every page. */
export const helpOf = ({ change }: EffectLine, kind: YieldKind | undefined): Change["how"] | undefined =>
  kind && change?.of.includes(kind) ? change.how : undefined;

/** The line gives some, or something costs less of it. */
export const isHelping = (line: EffectLine, kind: YieldKind | undefined): boolean => ["gives", "saves"].includes(helpOf(line, kind) ?? "");
