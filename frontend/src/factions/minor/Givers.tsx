import type { Joining } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { whoHasIt } from "./words";
import styles from "./Givers.module.css";

interface ChangesProps {
  changes: Joining["prices"][number]["changedBy"];
  /** Those that can pay it. */
  factions: Ref[];
}

/** "25% less with Foreign Affairs, Era 2 (not for the Aspects)". */
export function PriceChanges({ changes, factions }: ChangesProps) {
  return (
    <ul className={styles.changes}>
      {changes.map(({ times, by, era, onlyFor }) => (
        <li key={by.key}>
          {times === 0 ? "Free" : `${Math.abs(Math.round(100 * (1 - times)))}% ${times < 1 ? "less" : "more"}`} <Giver by={by} era={era} />
          <Who onlyFor={onlyFor} factions={factions} />
        </li>
      ))}
    </ul>
  );
}

export function Giver({ by, era }: { by: Ref; era?: number }) {
  return (
    <>
      with {by.kind === "deed" && "the Deed "}
      <ThingLink thing={by} />
      {era && `, Era\u00a0${era}`}
    </>
  );
}

export function Who({ onlyFor, factions }: { onlyFor: Ref[]; factions: Ref[] }) {
  const who = whoHasIt(onlyFor, factions);
  return who && <span className="muted"> ({who})</span>;
}
