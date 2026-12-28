import { useAddress } from "@/app/useAddress";
import { thenToCount } from "@/parts/thenToCount";

/** For a faction or a kind of Councilor that has nobody of the chosen class. */
export function EveryClass() {
  const { adjust } = useAddress();
  return <button onClick={() => thenToCount(() => adjust({ class: null }))}>Show every class</button>;
}
