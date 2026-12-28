import type { ReactNode } from "react";
import type { JoiningPrice } from "@/game/factionTypes";
import { forWhom } from "@/game/forWhom";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { isAmong } from "../words";
import styles from "./Givers.module.css";

interface ChangesProps {
  changes: JoiningPrice["changedBy"];
  /** Those that can pay it. */
  factions: Ref[];
  /** Other things that change it, as entries of the same list. */
  children?: ReactNode;
}

/** "25% less with Foreign Affairs, Era 2 (not for the Aspects)". */
export function PriceChanges({ changes, factions, children }: ChangesProps) {
  return (
    <ul className={styles.changes}>
      {changes.map(({ times, by, era, quest, onlyFor }) => (
        <li key={by.key}>
          {times === 0 ? "Free" : `${Math.abs(Math.round(100 * (1 - times)))}% ${times < 1 ? "less" : "more"}`} <Giver by={by} era={era} />
          {quest && (
            <>
              , from Quest <ThingLink thing={quest} />
            </>
          )}
          <Who onlyFor={onlyFor} factions={factions} />
        </li>
      ))}
      {children}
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
  // Only of those that it is about here.
  const who = forWhom(onlyFor.filter((one) => isAmong(factions, one)), factions);
  return who && <span className="muted"> ({who})</span>;
}
