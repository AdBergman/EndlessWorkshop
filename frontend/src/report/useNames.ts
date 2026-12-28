import { useState } from "react";
import { useExtraOrFailure } from "@/game/load";

/**
 * For our names of what the report names: it can do without them. `isComing` until they are there or have failed, and never again after that:
 * anything else on the page that fails can make the site forget all failures, and then this would wait for what nobody asks for.
 */
export function useNames<T>(path: string): { answer?: T; isComing: boolean } {
  const { answer, hasFailed } = useExtraOrFailure<T>(path);
  const [isSettled, setSettled] = useState(false);
  if (!isSettled && (answer || hasFailed)) setSettled(true);
  return { answer, isComing: !isSettled && !answer && !hasFailed };
}
