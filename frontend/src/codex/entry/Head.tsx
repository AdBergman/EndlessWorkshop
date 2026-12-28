import { titleId } from "@/app/place";
import type { ThingAnswer } from "@/game/codexTypes";
import { FactionDot } from "@/game/FactionDot";
import { ThingLink } from "@/game/ThingLink";
import { EffectIcon } from "./EffectIcon";
import { kindLine } from "./words";
import styles from "./Head.module.css";

/** What it is, its picture and its name. All but the name and the kind can come later. */
export function Head({ thing }: { thing: ThingAnswer }) {
  const { ref, faction, status, councilor } = thing;
  return (
    <header className={styles.head}>
      <EffectIcon thing={ref} isNegative={status && !status.good} />
      <div>
        <p className="kicker">{kindLine(thing)}</p>
        <h1 id={titleId} tabIndex={-1}>
          {ref.name}
        </h1>
        {faction && (
          <p className={styles.faction}>
            {faction.kind === "majorFaction" && <FactionDot faction={faction} />}
            <ThingLink thing={faction} />
          </p>
        )}
        {councilor && <p className={styles.faction}>Kind of Councilor: {councilor}</p>}
      </div>
    </header>
  );
}
