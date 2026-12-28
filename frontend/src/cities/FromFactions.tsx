import { FactionDot } from "@/game/FactionDot";
import { GameText } from "@/game/GameText";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { Approval } from "@/game/types";
import styles from "./FromFactions.module.css";

interface FromFactionsProps {
  lines: Approval["fromFactions"];
  /** Only its own. */
  faction?: Named;
}

/** What raises Approval without being built: above the list of what a City can have, because a faction has it from the start. */
export function FromFactions({ lines, faction }: FromFactionsProps) {
  // Two factions can have the same trait.
  const traits = Map.groupBy(
    lines.filter((one) => !faction || one.faction.key === faction.key),
    ({ trait }) => trait.key,
  );
  if (traits.size === 0) return null;
  return (
    <ul className={styles.lines} aria-label="From the traits of a faction">
      {[...traits].map(([key, same]) => (
        <li key={key}>
          {same.map((one) => (
            <span key={one.faction.key} className={styles.faction}>
              <FactionDot faction={one.faction} />
              <ThingLink thing={one.faction} />
            </span>
          ))}
          {same[0].lines.map(({ text }, index) => (
            <span key={index}>
              <GameText text={text} />{" "}
            </span>
          ))}
        </li>
      ))}
    </ul>
  );
}
