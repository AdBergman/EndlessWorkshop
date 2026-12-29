import { isFor } from "@/game/isFor";
import type { MyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import type { EraStart, TechnologiesAnswer, Technology } from "@/game/technologyTypes";

/* The rules of a plan: what a technology costs at its place, when an Era opens, what is missing, the cheapest order. */

/** Every faction begins with some technologies: one of its traits gives them. They cost nothing, and they count. */
export const startingOf = (technologies: Technology[], faction: Pick<Named, "key">) =>
  technologies.filter(
    (technology) =>
      isFor(technology, faction) &&
      technology.sources.some((source) => source.way === "trait" && isFor(source, faction)),
  );

/** What they are worked out from. */
export interface PlanRules extends Pick<TechnologiesAnswer, "priceLists" | "eras"> {
  /** Of all factions, by key. */
  technologies: Map<string, Technology>;
  faction: Named;
  /** What the faction begins with. These are free, they stand in no plan, and they count. */
  starting: Technology[];
  /** How many technologies the player has when the plan begins, the starting ones included. Which the others are, nobody has said. */
  known: number;
  /** The plan is what somebody has researched in a game, so nothing is missing in it. */
  isPlayed?: boolean;
}

/** @param known for a plan that begins in the middle of a game. Without it, or with fewer than the faction begins with, it begins with the game. */
export function rulesOf({ technologies, priceLists, eras }: TechnologiesAnswer, faction: Named, known = 0): PlanRules {
  const starting = startingOf(technologies, faction);
  return {
    technologies: new Map(technologies.map((technology) => [technology.ref.key, technology])),
    priceLists,
    eras,
    faction,
    starting,
    known: Math.max(known, starting.length),
  };
}

/** Technologies are known that stand nowhere: the plan begins in the middle of a game. */
export const beginsLater = ({ known, starting }: Pick<PlanRules, "known" | "starting">) => known > starting.length;

/** With how many technologies a new plan begins, from what the reader has said of the present game. Undefined: with the game. */
export function knownIn({ faction, era, technologies }: MyGame, rules: PlanRules): number | undefined {
  // The game is about another faction.
  if (faction && faction.key !== rules.faction.key) return undefined;
  const known = technologies ?? rules.eras.find((start) => start.era === era)?.technologies ?? 0;
  return beginsLater({ ...rules, known }) ? known : undefined;
}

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
  /** While technologies are missing before it, the least that anybody can pay: the missing ones count for the price as well. */
  price?: number;
  /** All prices up to here. */
  sum: number;
  warnings: Warning[];
  /** What it needs and the plan does not have, but a player can have by the time the plan begins. */
  perhapsKnown: Named[];
}

/** The price for somebody who has so many technologies, the starting ones included. Undefined: the game file does not say it. */
export function priceAt({ priceList, lowestPrice = 0 }: Technology, has: number, priceLists: number[][]): number | undefined {
  const price = priceList === undefined ? undefined : priceLists[priceList]?.[has];
  return price === undefined ? undefined : Math.max(price, lowestPrice);
}

/**
 * The price at a place of a plan, with the technologies that are still missing before it. A plan that begins with a late Era can miss so
 * many that no price list goes that far. Then it is the price without them.
 */
const priceInPlan = (technology: Technology, has: number, missing: number, priceLists: number[][]) =>
  priceAt(technology, has + missing, priceLists) ?? priceAt(technology, has, priceLists);

/** Nought for the first Era, and for one of which the game file does not say it. */
const opensAt = (era: number | undefined, eras: EraStart[]) => eras.find((start) => start.era === era)?.technologies ?? 0;

export const eraAt = (has: number, eras: EraStart[]) =>
  Math.max(1, ...eras.filter((start) => start.technologies <= has).map((start) => start.era));

/** The next Era, and how many technologies are missing for it. Undefined when all are open. */
export function nextEra(has: number, eras: EraStart[]): { era: number; missing: number } | undefined {
  const next = eras.filter((start) => start.technologies > has).sort((a, b) => a.technologies - b.technologies)[0];
  return next && { era: next.era, missing: next.technologies - has };
}

/** The Eras that a plan goes through. The first one is open when it begins. */
export function erasOf({ known, has, eras }: Pick<WorkedOut, "known" | "has" | "eras">): number[] {
  const first = eraAt(known, eras);
  return Array.from({ length: eraAt(has, eras) - first + 1 }, (_, index) => first + index);
}

/** The Eras that a plan opens, each with the Science for everything before it. */
export const opensEras = (plan: Pick<WorkedOut, "steps" | "known" | "has" | "eras">): { era: number; science: number }[] =>
  erasOf(plan)
    .slice(1)
    .map((era) => ({ era, science: plan.steps.findLast((step) => step.openEra < era)?.sum ?? 0 }));

/** Goes through a plan from its beginning, as the game would. */
export function stepsOf(planned: Named[], rules: PlanRules): Step[] {
  const places = new Map<string, number>();
  const seen = new Set(rules.starting.map((technology) => technology.ref.key));
  let has = rules.known;
  // So many more a player must have by now, or the Eras of the steps up to here would not be open.
  let missing = 0;
  let sum = 0;
  return planned
    .filter(({ key }) => !seen.has(key))
    .map((one) => {
      const technology = rules.technologies.get(one.key);
      const openEra = eraAt(has, rules.eras);
      const notCounted = whyNotCounted(technology, places, rules);
      const perhapsKnown = notCounted ? [] : technology!.requires.filter((other) => isPerhapsKnown(other, planned, rules));
      const warnings = notCounted ? [notCounted] : whatIsMissing(technology!, has, new Set([...seen, ...keysOf(perhapsKnown)]), planned, rules);
      seen.add(one.key);
      const step: Step = { planned: technology?.ref ?? one, technology, openEra, sum, warnings, perhapsKnown };
      if (notCounted) return step;
      if (!rules.isPlayed) missing = Math.max(missing, opensAt(technology!.era, rules.eras) - has);
      step.price = priceInPlan(technology!, has, missing, rules.priceLists);
      sum += step.price ?? 0;
      has += 1;
      step.sum = sum;
      step.place = places.size + 1;
      places.set(one.key, step.place);
      return step;
    });
}

const keysOf = (some: Named[]) => some.map(({ key }) => key);

/** When the plan begins, its Era was open for a while, and the plan does not have it as something still to come. */
function isPerhapsKnown({ key }: Named, planned: Named[], { technologies, eras, starting, known }: PlanRules): boolean {
  const era = technologies.get(key)?.era;
  if (!era || !beginsLater({ starting, known }) || [...planned, ...starting.map(({ ref }) => ref)].some((one) => one.key === key)) return false;
  return opensAt(era, eras) < known;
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

type TooEarly = Extract<Warning, { kind: "early" }>;

/** Those that wait for the same Era need the same: only the first of them has to say what. */
export const isFirstToWait = ({ era }: TooEarly, step: Step, steps: Step[]) =>
  steps.find(({ warnings }) => warnings.some((warning) => warning.kind === "early" && warning.era === era)) === step;

/** The first place at which its Era is open. Undefined: the plan has too few technologies for that. */
export function placeInTime({ opensAt }: TooEarly, { known, total }: WorkedOut): number | undefined {
  const place = opensAt - known + 1;
  return place <= total.technologies ? place : undefined;
}

/**
 * What came before its Era in an order that was played, where it is no mistake: the game can hand something over. Everything before it is
 * counted, also what is gone today, so that nothing is said to be early only because we know too little.
 */
export const beforeTheirEra = (steps: Step[], { known }: PlanRules): { era: number; technology: Named }[] =>
  steps.flatMap(({ planned, warnings }, index) =>
    warnings.flatMap((warning) =>
      warning.kind === "early" && warning.opensAt > known + index ? { era: warning.era, technology: planned } : [],
    ),
  );

/** What makes research cheaper in a plan. Its prices are those of the lists, so a discount is named and not calculated. */
export const discountsOf = (steps: Step[]): string[] => steps.flatMap(({ technology }) => technology?.makesResearchCheaper.map(({ name }) => name) ?? []);

export interface Total {
  technologies: number;
  /** At least so much, while technologies are missing. */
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

/** A plan with everything that follows from its order. */
export interface WorkedOut extends PlanRules {
  steps: Step[];
  total: Total;
  /** How many technologies a player has after it. */
  has: number;
}

export function workOut(planned: Named[], rules: PlanRules): WorkedOut {
  const steps = stepsOf(planned, rules);
  const total = { ...totalOf(steps), ...(rules.isPlayed && { short: undefined }) };
  return { ...rules, steps, total, has: rules.known + total.technologies };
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
 * The lowest total at which every Era unlocks in time and nothing comes before what it needs, as far as the plan allows it.
 * Of two with the same price the reader's order stays. What no Era opens stays where it is, and the second of two that
 * exclude each other goes to the end.
 */
export function cheapestOrder(planned: Named[], rules: PlanRules): Named[] {
  const steps = stepsOf(planned, rules);
  const isSecond = (step: Step) => step.warnings.some(({ kind }) => kind === "exclusive");
  const inEras = steps.flatMap(({ technology, place }) => (technology?.era && place ? { ...technology, era: technology.era, place } : []));
  const sorted = cheapestWay(inEras, inEras.map(({ place }) => rules.known + place - 1), rules);
  return [...steps.filter((step) => !isSecond(step)), ...steps.filter(isSecond)]
    .map((step) => (step.technology?.era && step.place ? sorted.shift()!.ref : step.planned))
    .map(({ key, name }) => ({ key, name }));
}

type InEra = Technology & { era: number };

interface Way {
  science: number;
  order: InEra[];
}

/**
 * A dear technology rises more with each place than a cheap one. So at each place the right one is either the dearest that is
 * open, or one that another still needs: which of them, only the total says.
 * @param places how many technologies a player has at each of them
 */
function cheapestWay(all: InEra[], places: number[], { priceLists, eras }: PlanRules): InEra[] {
  const known = new Map<string, Way>();
  const needs = ({ requires }: InEra, { ref }: InEra) => requires.some(({ key }) => key === ref.key);

  const wayThrough = (left: InEra[], missingBefore: number): Way => {
    if (left.length === 0) return { science: 0, order: [] };
    const id = [missingBefore, ...left.map(({ ref }) => ref.key)].join();
    const before = known.get(id);
    if (before) return before;

    const has = places.at(-left.length)!;
    const free = left.filter((one) => !left.some((other) => needs(one, other)));
    // When none of their Eras is open, the plan is too short for them, and the lowest is next.
    const lowest = Math.min(...free.map((one) => one.era));
    const missing = Math.max(missingBefore, opensAt(lowest, eras) - has);
    const era = Math.max(eraAt(has + missing, eras), lowest);
    const priceOf = (one: InEra) => priceInPlan(one, has, missing, priceLists) ?? 0;
    const open = free.filter((one) => one.era <= era);
    const highest = Math.max(...open.map(priceOf));
    const dearest = open.find((one) => priceOf(one) === highest);
    const cheapest = open
      .filter((one) => one === dearest || left.some((other) => needs(other, one)))
      .map((next): Way => {
        const { science, order } = wayThrough(left.filter((one) => one !== next), missing);
        return { science: priceOf(next) + science, order: [next, ...order] };
      })
      .reduce((best, way) => (way.science < best.science ? way : best));
    known.set(id, cheapest);
    return cheapest;
  };
  return wayThrough(all, 0).order;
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
