import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import type { EraStart, TechnologiesAnswer, Technology } from "@/game/technologyTypes";
import { startingOf } from "./technologyList";

/* The rules of a plan: what a technology costs at its place, when an Era opens, what is missing, the cheapest order. */

/** What they are worked out from. */
export interface PlanRules extends Pick<TechnologiesAnswer, "priceLists" | "eras"> {
  /** Of all factions, by key. */
  technologies: Map<string, Technology>;
  faction: Named;
  /** What the faction begins with. These are free, they stand in no plan, and they count. */
  starting: Technology[];
}

export const rulesOf = ({ technologies, priceLists, eras }: TechnologiesAnswer, faction: Named): PlanRules => ({
  technologies: new Map(technologies.map((technology) => [technology.ref.key, technology])),
  priceLists,
  eras,
  faction,
  starting: startingOf(technologies, faction),
});

/** What is wrong at a place. It never stops anything. */
export type Warning =
  | { kind: "gone" }
  | { kind: "otherFaction" }
  /** A quest hands it over. The game file does not say whether it counts. */
  | { kind: "given" }
  /** The other one is there already. */
  | { kind: "exclusive"; other: Named; place: number }
  | { kind: "needs"; other: Named; isLater: boolean }
  | { kind: "early"; era: number; opensAt: number; has: number };

/** A planned technology at its place. */
export interface Step {
  planned: Named;
  /** Undefined when the game no longer has it. */
  technology?: Technology;
  /** The Era that is open at this place. */
  openEra: number;
  /** Its number. Undefined when it does not count, and then it has no price either. */
  place?: number;
  price?: number;
  /** All prices up to here. */
  sum: number;
  warnings: Warning[];
}

/** The price for somebody who has so many technologies, the starting ones included. Undefined: the game file does not say it. */
export function priceAt({ priceList, lowestPrice = 0 }: Technology, has: number, priceLists: number[][]): number | undefined {
  const price = priceList === undefined ? undefined : priceLists[priceList]?.[has];
  return price === undefined ? undefined : Math.max(price, lowestPrice);
}

export const eraAt = (has: number, eras: EraStart[]) =>
  Math.max(1, ...eras.filter((start) => start.technologies <= has).map((start) => start.era));

/** The next Era, and how many technologies are missing for it. Undefined when all are open. */
export function nextEra(has: number, eras: EraStart[]): { era: number; missing: number } | undefined {
  const next = eras.filter((start) => start.technologies > has).sort((a, b) => a.technologies - b.technologies)[0];
  return next && { era: next.era, missing: next.technologies - has };
}

/** Goes through a plan from its beginning, as the game would. */
export function stepsOf(planned: Named[], rules: PlanRules): Step[] {
  const places = new Map<string, number>();
  const seen = new Set(rules.starting.map((technology) => technology.ref.key));
  let has = rules.starting.length;
  let sum = 0;
  return planned
    .filter(({ key }) => !seen.has(key))
    .map((one) => {
      const technology = rules.technologies.get(one.key);
      const openEra = eraAt(has, rules.eras);
      const notCounted = whyNotCounted(technology, places, rules);
      const warnings = notCounted ? [notCounted] : whatIsMissing(technology!, has, seen, planned, rules);
      seen.add(one.key);
      const step: Step = { planned: technology?.ref ?? one, technology, openEra, sum, warnings };
      if (notCounted) return step;
      step.price = priceAt(technology!, has, rules.priceLists);
      sum += step.price ?? 0;
      has += 1;
      step.sum = sum;
      step.place = places.size + 1;
      places.set(one.key, step.place);
      return step;
    });
}

function whyNotCounted(technology: Technology | undefined, places: Map<string, number>, rules: PlanRules): Warning | undefined {
  if (!technology) return { kind: "gone" };
  if (!isFor(technology, rules.faction)) return { kind: "otherFaction" };
  if (!technology.era && technology.priceList === undefined) return { kind: "given" };
  const other = technology.excludes.find(({ key }) => places.has(key));
  return other && { kind: "exclusive", other, place: places.get(other.key)! };
}

function whatIsMissing(technology: Technology, has: number, seen: Set<string>, planned: Named[], rules: PlanRules): Warning[] {
  const needs = technology.requires
    .filter(({ key }) => !seen.has(key))
    .map((other): Warning => ({ kind: "needs", other, isLater: planned.some(({ key }) => key === other.key) }));
  const start = rules.eras.find(({ era }) => era === technology.era);
  if (!start || start.technologies <= has) return needs;
  return [...needs, { kind: "early", era: start.era, opensAt: start.technologies, has }];
}

export interface Total {
  technologies: number;
  science: number;
  /** So many of them have no known price. */
  withoutPrice: number;
  /** The Era that the plan is furthest from where it needs it. */
  short?: { era: number; missing: number };
}

export function totalOf(steps: Step[]): Total {
  const counted = steps.filter((step) => step.place);
  const short = steps
    .flatMap((step) => step.warnings)
    .flatMap((warning) => (warning.kind === "early" ? { era: warning.era, missing: warning.opensAt - warning.has } : []))
    .sort((a, b) => b.missing - a.missing)[0];
  return {
    technologies: counted.length,
    science: steps.at(-1)?.sum ?? 0,
    withoutPrice: counted.filter((step) => step.price === undefined).length,
    short,
  };
}

/** Puts a technology before another one, or at the end. It moves if it is in the plan already. */
export function putBefore(planned: Named[], { key, name }: Named, before?: string): Named[] {
  const others = planned.filter((one) => one.key !== key);
  const index = others.findIndex((one) => one.key === before);
  return others.toSpliced(index < 0 ? others.length : index, 0, { key, name });
}

/** The Eras one after the other, in each the reader's own order. What no Era opens is last. */
export function sortedByEra(planned: Named[], { technologies }: PlanRules): Named[] {
  const eraOf = ({ key }: Named) => technologies.get(key)?.era ?? Infinity;
  // Infinity from itself is no number.
  return planned.toSorted((a, b) => (eraOf(a) === eraOf(b) ? 0 : eraOf(a) - eraOf(b)));
}

/**
 * At each place the technology of the highest Era that is open there, because the price of a late Era rises most with each
 * place. In an Era the reader's order stays, and what a technology needs goes before it. What no Era opens stays where it
 * is, and the second of two that exclude each other goes to the end.
 */
export function cheapestOrder(planned: Named[], rules: PlanRules): Named[] {
  const steps = stepsOf(planned, rules);
  const seconds = steps.filter((step) => step.warnings.some(({ kind }) => kind === "exclusive"));
  const inEras = steps.flatMap(({ technology, place }) => (technology?.era && place ? { ...technology, era: technology.era } : []));
  const left = new Set(inEras);
  let has = rules.starting.length;

  const next = () => {
    const eras = [...left].map((technology) => technology.era);
    const openEras = eras.filter((era) => era <= eraAt(has, rules.eras));
    const era = openEras.length > 0 ? Math.max(...openEras) : Math.min(...eras);
    let best = [...left].find((technology) => technology.era === era)!;
    left.delete(best);
    for (let needed = neededFirst(best); needed; needed = neededFirst(best)) {
      left.add(best);
      left.delete(needed);
      best = needed;
    }
    return best.ref;
  };
  const neededFirst = ({ requires }: Technology) => [...left].find(({ ref }) => requires.some(({ key }) => key === ref.key));

  const order = steps
    .filter((step) => !seconds.includes(step))
    .map((step) => {
      const one = step.technology?.era && step.place ? next() : step.planned;
      if (step.place) has += 1;
      return one;
    });
  const cheapest = [...order, ...seconds.map((step) => step.planned)].map(({ key, name }) => ({ key, name }));
  // Where something is needed first the rule can miss the very cheapest order. It never makes a good one dearer.
  const isPossible = steps.every((step) => step.warnings.every(({ kind }) => kind !== "early" && kind !== "needs"));
  return isPossible && totalOf(steps).science <= totalOf(stepsOf(cheapest, rules)).science ? planned : cheapest;
}

/** What "Add all" adds from a group, and which it leaves to the reader because only one of each pair can be researched. */
export function whatToAdd(group: Technology[], planned: Named[], { starting }: PlanRules) {
  const isPlanned = ({ key }: Named) => planned.some((one) => one.key === key);
  const missing = group.filter(({ ref }) => !isPlanned(ref) && !starting.some((one) => one.ref.key === ref.key));
  const added: Technology[] = [];
  const pairs = new Map<string, Named[]>();
  for (const technology of missing) {
    const other = technology.excludes.find((one) => isPlanned(one) || missing.some(({ ref }) => ref.key === one.key));
    if (other) pairs.set([technology.ref.key, other.key].sort().join(), [technology.ref, other]);
    else added.push(technology);
  }
  return { added, leftOut: [...pairs.values()] };
}
