import type { AddressChanges } from "@/app/useAddress";
import type { WorkedOut } from "@/game/plan/plan";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";

/* The four lists of a plan: its order, and what it opens. */

/** As the address says it, in the order of the page. The first one stands for no word. */
export const planLists = ["order", "improvements", "districts", "units"] as const;
export type PlanList = (typeof planLists)[number];
export type OpenedList = Exclude<PlanList, "order">;

export const readList = (params: URLSearchParams): PlanList => planLists.find((list) => list === params.get("list")) ?? "order";
export const toList = (list: PlanList): AddressChanges => ({ list: list === "order" ? null : list });

/** The label of its table. */
export const tableOf = (list: PlanList, plan: string) =>
  ({ order: plan, improvements: "Improvements of the plan", districts: "Districts of the plan", units: "Units of the plan" })[list];

const kinds: Record<OpenedList, string> = { improvements: "improvement", districts: "district", units: "unit" };

/** A building or a unit that a plan opens. */
export interface Opened {
  thing: Ref;
  /** The first one in the plan that opens it. */
  technology: Technology;
}

/**
 * What a player can build or have through the plan, in its order. Without what he can build from the start, and without the technologies
 * that he cannot research, because they are for others or exclusive with one before them.
 */
export function openedBy({ starting, steps }: WorkedOut, list: OpenedList): Opened[] {
  const planned = steps.flatMap(({ technology, warnings }) =>
    technology && !warnings.some(({ kind }) => kind === "otherFaction" || kind === "exclusive") ? technology : [],
  );
  const seen = new Set(starting.flatMap(({ unlocks }) => unlocks.map(({ thing }) => thing?.key)));
  return planned.flatMap((technology) =>
    technology.unlocks.flatMap(({ thing }) => {
      if (thing?.kind !== kinds[list] || seen.has(thing.key)) return [];
      seen.add(thing.key);
      return { thing, technology };
    }),
  );
}
