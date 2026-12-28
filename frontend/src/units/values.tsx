import type { ReactNode } from "react";
import { Costs } from "@/game/Costs";
import { NotKnown } from "@/game/NotKnown";
import type { Combat, Unit } from "@/game/unitTypes";
import { isRecruited, priceAt, priceEra, type PathUnit } from "./paths";

/** One value from the fight, or "Not known": the game file says nothing about the fight of some units. */
export function CombatValue({ unit, of }: { unit: Unit; of: (combat: Combat) => ReactNode }) {
  return unit.combat ? <>{of(unit.combat)}</> : <NotKnown />;
}

/** The price of the last step in an Era: "300 Industry to recruit". */
export function Price({ unit, era }: { unit: PathUnit; era?: number }) {
  const costs = priceAt(unit, priceEra(unit, era));
  if (costs.length === 0) return null;
  return <Costs costs={costs} purpose={isRecruited(unit) ? "to recruit" : "to specialize"} />;
}
