import type { ReactNode } from "react";
import { NotKnown } from "@/game/NotKnown";
import { priceInWords } from "@/game/price";
import type { Combat, Cost, Unit } from "@/game/types";
import { isRecruited, priceAt, priceEra, type PathUnit } from "./paths";
import styles from "./values.module.css";

/** One value from the fight, or "Not known": the game file says nothing about the fight of some units. */
export function CombatValue({ unit, of }: { unit: Unit; of: (combat: Combat) => ReactNode }) {
  return unit.combat ? <>{of(unit.combat)}</> : <NotKnown />;
}

interface CriticalProps {
  combat: Combat;
  /** What a critical hit deals, in percent of the highest damage. Without it only the chance is printed. */
  percent?: number | null;
}

/** "20%, for 120". None: the chance is known, and it is 0. */
export function Critical({ combat, percent }: CriticalProps) {
  if (combat.criticalChance === 0) return <span className="muted">None</span>;
  return (
    <>
      {Number((combat.criticalChance * 100).toFixed(1))}%
      {percent != null && <span className={styles.also}>, for {(combat.damageMax * percent) / 100}</span>}
    </>
  );
}

/** For a table: "Start", "2" or "No Era". */
export function ShortEra({ unit }: { unit: Unit }) {
  if (unit.fromTheStart) return <>Start</>;
  return unit.era ? <>{unit.era}</> : <span className="muted">No Era</span>;
}

export function Upkeep({ unit }: { unit: Unit }) {
  return unit.upkeep === null ? <NotKnown /> : <>{unit.upkeep} Dust each turn</>;
}

/** The price of the last step in an Era: "300 Industry to recruit". */
export function Price({ unit, era }: { unit: PathUnit; era?: number }) {
  const costs = priceAt(unit, priceEra(unit, era));
  if (costs.length === 0) return null;
  return <Costs costs={costs} purpose={isRecruited(unit) ? "to recruit" : "to specialize"} />;
}

/** Prices in words. One that is in the game's data but looks like a leftover stands under them, with that doubt. */
export function Costs({ costs, purpose }: { costs: Cost[]; purpose?: string }) {
  const doubtful = costs.filter((cost) => cost.notConfirmed);
  return (
    <>
      {priceInWords(costs.filter((cost) => !cost.notConfirmed))}
      {purpose && <span className="muted"> {purpose}</span>}
      {doubtful.length > 0 && <small className={styles.doubtful}>also {priceInWords(doubtful)}, not confirmed</small>}
    </>
  );
}
