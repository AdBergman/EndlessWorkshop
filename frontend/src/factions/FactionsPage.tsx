import { use } from "react";
import { Navigate, useParams } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Answer } from "@/game/Answer";
import type { FactionsAnswer, MajorFactionAnswer } from "@/game/factionTypes";
import { load } from "@/game/load";
import { FactionEntry } from "./FactionEntry";
import { FactionIndex } from "./FactionIndex";

/** All factions, or the one of the address. */
export default function FactionsPage() {
  const { key } = useParams();
  if (!key) return <FactionIndex />;
  return (
    <Answer
      of="factions"
      failed={(tryAgain) => (
        <FactionIndex>
          <p role="alert">
            The factions could not be loaded. <button onClick={tryAgain}>Try again</button>
          </p>
        </FactionIndex>
      )}
    >
      <OneFaction factionKey={key} />
    </Answer>
  );
}

function OneFaction({ factionKey }: { factionKey: string }) {
  const path = `/factions/${encodeURIComponent(factionKey)}`;
  // Asked for at the same time as the list, not after it.
  void load<MajorFactionAnswer>(path);
  const { major, minor } = use(load<FactionsAnswer>("/factions"));
  const isIt = ({ ref }: { ref: { key: string } }) => ref.key === factionKey;
  const line = major.find(isIt);
  if (line) return <FactionEntry line={line} path={path} factions={major} />;

  const other = minor.find(isIt);
  const elsewhere = other && addressOf(other.ref);
  return elsewhere ? <Navigate to={elsewhere} replace /> : <FactionIndex notice="No faction has this address. These are all of them:" />;
}
