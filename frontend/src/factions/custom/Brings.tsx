import type { CustomFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import type { Affinity } from "./ownFaction";
import { broughtBy, traitsOf } from "./words";

/** The traits that come with an affinity, and those that nobody can buy because of them. */
export function Brings({ affinity: { faction, brings }, answer }: { affinity: Affinity; answer: CustomFactionAnswer }) {
  const notForSale = broughtBy(faction, traitsOf(answer));
  return (
    <>
      <Names things={brings} />
      {notForSale.length > 0 && (
        <>
          , so you cannot buy <Names things={notForSale} />
        </>
      )}
      .
    </>
  );
}
