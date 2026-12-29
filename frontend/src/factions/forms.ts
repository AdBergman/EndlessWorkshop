import type { UnitRow } from "@/game/factionTypes";

export interface Form {
  unit: UnitRow;
  next: Form[];
}

/** What each of them becomes comes after it, those from the start first. */
export function formsOf(units: UnitRow[], before?: UnitRow): Form[] {
  const isNext = ({ evolvesFrom }: UnitRow) =>
    before ? evolvesFrom?.key === before.ref.key : !units.some(({ ref }) => ref.key === evolvesFrom?.key);
  const when = ({ fromTheStart, era = 99 }: UnitRow) => (fromTheStart ? 0 : era);
  return units
    .filter(isNext)
    .toSorted((a, b) => when(a) - when(b))
    .map((unit) => ({ unit, next: formsOf(units, unit) }));
}

/** Those that are recruited. Where all come from one, that one and what it can become first. */
export function recruited(units: UnitRow[]): UnitRow[] {
  const forms = formsOf(units);
  return (forms.length === 1 ? [forms[0], ...forms[0].next] : forms).map(({ unit }) => unit);
}
