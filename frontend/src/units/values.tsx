import { Costs } from "@/game/Costs";
import { isRecruited, priceAt, priceEra, type PathUnit } from "./paths";

/** The price of the last step in an Era: "300 Industry to recruit". */
export function Price({ unit, era }: { unit: PathUnit; era?: number }) {
  const costs = priceAt(unit, priceEra(unit, era));
  if (costs.length === 0) return null;
  return <Costs costs={costs} purpose={isRecruited(unit) ? "to recruit" : "to specialize"} />;
}
