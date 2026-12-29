import type { MajorFactionLine } from "@/game/factionTypes";

export const mostCompared = 3;

/** As the address has them: "compare=Faction_Aspect,Faction_Mukag". Empty: the comparison is open, and nobody is chosen yet. */
export const comparedIn = (params: URLSearchParams, all: MajorFactionLine[]): MajorFactionLine[] =>
  [...new Set(params.get("compare")?.split(","))].flatMap((key) => all.find(({ ref }) => ref.key === key) ?? []).slice(0, mostCompared);

const nobody = "none";
export const inAddress = (some: { ref: { key: string } }[]) => some.map(({ ref }) => ref.key).join(",") || nobody;
