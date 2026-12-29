import { lazy } from "react";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";

/** Loaded when somebody opens it: no list and no page of a faction needs it before. */
const FactionComparison = lazy(async () => ({ default: (await import("./FactionComparison")).FactionComparison }));

/** Stands on every page from which factions can be compared. */
export function OpenComparison() {
  const { params } = useAddress();
  return (
    params.has("compare") && (
      <Answer of="comparison">
        <FactionComparison />
      </Answer>
    )
  );
}
