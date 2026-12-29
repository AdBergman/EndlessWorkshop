import type { Cost } from "@/game/types";
import type { Unit } from "@/game/unitTypes";
import { withA } from "@/game/words";
import { pictures } from "./pictures";

/** A unit with its earlier forms: its Era and its whole price depend on them. */
export interface PathUnit extends Unit {
  /** From the base form to this unit. */
  path: PathUnit[];
  /** The form that its line begins with: the base form, or one that is another kind of unit than the one it came from. */
  line: PathUnit;
}

export function withPaths(units: Unit[]): PathUnit[] {
  const all = units.map((unit) => ({ ...unit, path: [] as PathUnit[] }) as PathUnit);
  const byKey = new Map(all.map((unit) => [unit.ref.key, unit]));
  for (const unit of all) {
    let form: PathUnit | undefined = unit;
    while (form && !unit.path.includes(form)) {
      unit.path.unshift(form);
      form = byKey.get(form.evolvesFrom?.key ?? "");
    }
  }
  for (const unit of all) {
    // Nobody has a form from the start whose earlier forms come later.
    unit.fromTheStart = unit.path.every((form) => form.fromTheStart);
    // A larva can become a Behemoth, which has a picture of its own.
    const isNew = (form: PathUnit, index: number) =>
      index === 0 || (form.ref.key in pictures && form.unitClass.key !== unit.path[index - 1].unitClass.key);
    unit.line = unit.path.findLast(isNew)!;
  }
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

/** What its price is for, where that is no unit: "to upgrade a Legionary". Undefined for one that is recruited. */
export function upgradeInWords(unit: PathUnit): string | undefined {
  const before = unit.path.at(-2);
  return before && !isRecruited(unit) ? `to upgrade ${withA(before.ref.name)}` : undefined;
}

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

/**
 * All units in the order of a table: a line under the other, and in each line every form above what it becomes. The major factions stand
 * first, and what belongs to none is last.
 */
export function inLines(units: PathUnit[]): PathUnit[] {
  const rankOf = ({ faction }: Unit) => (faction ? Number(faction.kind !== "majorFaction") : 2);
  const formsFrom = (form: PathUnit): PathUnit[] => [form, ...nextForms(form, units).flatMap(formsFrom)];
  return units
    .filter((unit) => unit.line === unit)
    .sort(
      (a, b) =>
        rankOf(a) - rankOf(b) ||
        (a.faction?.name ?? "").localeCompare(b.faction?.name ?? "", "en") ||
        (eraOf(a) ?? Infinity) - (eraOf(b) ?? Infinity) ||
        a.ref.name.localeCompare(b.ref.name, "en"),
    )
    .flatMap(formsFrom);
}

/** What a unit becomes in its own line. */
const nextForms = (unit: PathUnit, among: PathUnit[]) => among.filter(({ line, path }) => line === unit.line && path.at(-2) === unit);

/** Whether the lines can be drawn: every earlier form of a row stands above it. */
export const areWholeLines = (rows: PathUnit[]) => rows.every((unit) => unit === unit.line || rows.includes(unit.path.at(-2)!));

/** How many steps a unit is away from the beginning of its line. */
export const stepInLine = ({ path, line }: PathUnit) => path.length - 1 - path.indexOf(line);

/** What is drawn beside a name, one for each step: the line goes past, it turns off to the name, it ends there, or it has ended above. */
export type Stroke = "past" | "fork" | "end" | "none";

export function strokesOf(unit: PathUnit, rows: PathUnit[]): Stroke[] {
  return stepsOf(unit, rows).map(({ form, isLast }) => {
    if (form === unit) return isLast ? "end" : "fork";
    return isLast ? "none" : "past";
  });
}

/** Beside the details of a unit, which stand between it and what follows. */
export function strokesUnder(unit: PathUnit, rows: PathUnit[]): Stroke[] {
  const before = stepsOf(unit, rows).map(({ isLast }): Stroke => (isLast ? "none" : "past"));
  return nextForms(unit, rows).length > 0 ? [...before, "past"] : before;
}

const stepsOf = ({ path, line }: PathUnit, rows: PathUnit[]) =>
  path
    .slice(path.indexOf(line) + 1)
    .map((form) => ({ form, isLast: nextForms(form.path.at(-2)!, rows).at(-1) === form }));
