import type { Cost } from "@/game/types";
import type { Unit } from "@/game/unitTypes";

/** A unit with its earlier forms: its Era and its whole price depend on them. */
export interface PathUnit extends Unit {
  /** From the base form to this unit. */
  path: PathUnit[];
}

export function withPaths(units: Unit[]): PathUnit[] {
  const all = units.map((unit): PathUnit => ({ ...unit, path: [] }));
  const byKey = new Map(all.map((unit) => [unit.ref.key, unit]));
  for (const unit of all) {
    let form: PathUnit | undefined = unit;
    while (form && !unit.path.includes(form)) {
      unit.path.unshift(form);
      form = byKey.get(form.evolvesFrom?.key ?? "");
    }
  }
  // Nobody has a form from the start whose earlier forms come later.
  for (const unit of all) unit.fromTheStart = unit.path.every((form) => form.fromTheStart);
  return all;
}

/** The first Era in which a unit can be had. 0: from the start. Undefined: it has no fixed Era. */
export const eraOf = (unit: Unit): number | undefined => (unit.fromTheStart ? 0 : unit.era);

/** The Era whose prices a path shows: the wanted one, but never one in which its base form cannot be had yet. */
export function priceEra({ path: [base] }: PathUnit, wanted = 0): number {
  return Math.max(wanted, base.era ?? 1, base.costs.at(0)?.fromEra ?? 1);
}

/** The first Era in which all of these can be had. One without a fixed Era counts from its first price. */
export const firstEraOf = (...units: PathUnit[]) => Math.max(...units.flatMap((unit) => [eraOf(unit) ?? 0, priceEra(unit)]));

/** A base form is recruited, a later one is specialized. */
export const isRecruited = (unit: Unit) => unit.costs.some((cost) => cost.purpose === "recruit");

/** What one step costs in an Era: of each currency the entry that holds then. */
export function priceAt(unit: Unit, era: number): Cost[] {
  const purpose = isRecruited(unit) ? "recruit" : "upgrade";
  const holding = new Map<string, Cost>();
  for (const cost of unit.costs) {
    if (cost.purpose !== purpose) continue;
    if (!holding.has(cost.currency.key) || (cost.fromEra ?? 0) <= era) holding.set(cost.currency.key, cost);
  }
  return [...holding.values()];
}

/** All steps together, one sum for each currency, in the order the path needs them. */
export function wholePrice(path: PathUnit[], era: number): Cost[] {
  const sums: Cost[] = [];
  for (const cost of path.flatMap((form) => priceAt(form, era))) {
    if (cost.notConfirmed) continue;
    const sum = sums.find((other) => other.currency.key === cost.currency.key && other.amount !== undefined);
    // A price that is a rule cannot be added up.
    if (sum && cost.amount !== undefined) sum.amount! += cost.amount;
    else sums.push({ ...cost });
  }
  return sums;
}

/** The prices of recruiting a unit one after the other: each holds until the next. */
export function recruitingByEra(unit: PathUnit): { from: number; to?: number; costs: Cost[] }[] {
  const first = priceEra(unit);
  const changes = [...new Set(unit.costs.map((cost) => cost.fromEra ?? 1))].sort((a, b) => a - b);
  return changes
    .map((era, index) => ({
      from: Math.max(era, first),
      to: index + 1 < changes.length ? changes[index + 1] - 1 : undefined,
      costs: priceAt(unit, era).filter((cost) => !cost.notConfirmed),
    }))
    .filter(({ from, to = from }) => from <= to);
}
