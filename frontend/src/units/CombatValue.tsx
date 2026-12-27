import { NotKnown } from "@/game/NotKnown";
import type { Combat, Unit } from "@/game/types";

/** One value from the fight, or "Not known": the game file says nothing about the fight of some units. */
export function CombatValue({ unit, of }: { unit: Unit; of: (combat: Combat) => string | number }) {
  return unit.combat ? <>{of(unit.combat)}</> : <NotKnown />;
}
