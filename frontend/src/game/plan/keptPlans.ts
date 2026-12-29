import { readAmount } from "@/game/myGame";
import { readNamed, type Named } from "@/game/named";

/** An order of research for one faction, kept in this browser. */
export interface Plan {
  id: number;
  name: string;
  faction: Named;
  technologies: Named[];
  /** How many technologies the player has when it begins, the starting ones included. Absent: it begins with the game. */
  known?: number;
}

/** One from somewhere else. Without a name it gets the usual one. */
export type NewPlan = Pick<Plan, "faction" | "technologies" | "known"> & { name?: string };

/** So many can be made. */
export const mostPlans = 50;

/** The one used last is first. Whatever is no plan is left out: the browser may hold anything under this name. */
export function readPlans(kept: unknown): Plan[] {
  const plans: Plan[] = [];
  for (const one of Array.isArray(kept) ? kept : []) {
    const { id, name, faction, technologies, known } = (one ?? {}) as Partial<Record<keyof Plan, unknown>>;
    const whose = readNamed(faction);
    if (!whose) continue;
    const fresh = newPlan(plans, whose);
    const isFree = Number.isSafeInteger(id) && !plans.some((plan) => plan.id === id);
    plans.push({
      id: isFree ? (id as number) : fresh.id,
      name: typeof name === "string" && name.trim() ? name : fresh.name,
      faction: whose,
      technologies: Array.isArray(technologies) ? withoutDoubles(technologies.flatMap((technology) => readNamed(technology) ?? [])) : [],
      known: typeof known === "number" ? readAmount(`${known}`) : undefined,
    });
  }
  return plans;
}

export const withoutDoubles = (technologies: Named[]) => [...new Map(technologies.map((one) => [one.key, one])).values()];

/** "Last Lords plan", then "Last Lords plan 2". */
export function newPlan(plans: Plan[], { key, name }: Named, wanted = `${name} plan`): Plan {
  const isTaken = (words: string) => plans.some((plan) => plan.name === words);
  let words = wanted;
  for (let number = 2; isTaken(words); number++) words = `${wanted} ${number}`;
  return { id: Math.max(0, ...plans.map((plan) => plan.id)) + 1, name: words, faction: { key, name }, technologies: [] };
}

/** The same order for the same faction, from the same beginning. The name says nothing: a second plan gets another one. */
export const isSameOrder = (one: NewPlan, other: NewPlan) =>
  one.faction.key === other.faction.key &&
  one.known === other.known &&
  one.technologies.length === other.technologies.length &&
  one.technologies.every(({ key }, index) => key === other.technologies[index].key);

/** The plan that is open for a faction: the one used last. */
export const planOf = (plans: Plan[], faction: Named) => plans.find((plan) => plan.faction.key === faction.key);
