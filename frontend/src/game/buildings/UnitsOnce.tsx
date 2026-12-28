import type { Building } from "@/game/cityTypes";
import { ThingLink } from "@/game/ThingLink";

/** Units that come with a building. */
export function UnitsOnce({ unit, amount }: Building["givesUnits"][number]) {
  return (
    <>
      {amount} <ThingLink thing={unit}>{amount === 1 ? unit.name : `${unit.name}s`}</ThingLink>, once
    </>
  );
}
