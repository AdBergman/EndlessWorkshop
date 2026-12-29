import type { AddressChanges } from "@/app/useAddress";
import type { MajorFactionLine } from "@/game/factionTypes";
import type { Ref } from "@/game/types";

export const mostCompared = 3;

/** Nobody is chosen yet, or nobody any more. The comparison is open and asks for the first. */
const nobody = "choose";

/** "compare=Faction_Aspect,Faction_Mukag" */
export const comparing = (some: Ref[]): AddressChanges => ({ compare: some.map(({ key }) => key).join(",") || nobody });
export const noComparison: AddressChanges = { compare: null };

/** Those of the address, in its order. */
export const comparedIn = (params: URLSearchParams, all: MajorFactionLine[]): MajorFactionLine[] =>
  [...new Set(params.get("compare")?.split(","))].flatMap((key) => all.find(({ ref }) => ref.key === key) ?? []).slice(0, mostCompared);
