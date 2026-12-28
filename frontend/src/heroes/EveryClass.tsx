import { useAddress } from "@/app/useAddress";
import { focusSearch } from "@/parts/focusSearch";

/** For a faction or a kind of Councilor that has nobody of the chosen class. */
export function EveryClass() {
  const { adjust } = useAddress();
  const show = () => {
    adjust({ class: null });
    focusSearch();
  };
  return <button onClick={show}>Show every class</button>;
}
