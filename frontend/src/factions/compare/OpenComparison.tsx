import { lazy, Suspense } from "react";
import { useAddress } from "@/app/useAddress";

/** Loaded when somebody opens it: no list and no page of a faction needs it before. */
const FactionComparison = lazy(async () => ({ default: (await import("./FactionComparison")).FactionComparison }));

/** Stands on every page from which factions can be compared. */
export function OpenComparison() {
  const { params } = useAddress();
  return (
    params.has("compare") && (
      <Suspense>
        <FactionComparison />
      </Suspense>
    )
  );
}
