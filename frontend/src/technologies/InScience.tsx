import { science } from "@/game/price";
import { ShortPrice } from "@/game/ShortPrice";

/** The price of a technology. A phone has no room for the word beside the button for the plan. */
export const InScience = ({ amount, before }: { amount: number; before?: string }) => (
  <ShortPrice costs={[{ currency: science, amount }]} before={before} neverNamed />
);
