import { GameText } from "@/game/GameText";
import type { EraStart } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { openingInWords, science } from "./words";
import styles from "./EraHeading.module.css";

interface EraHeadingProps {
  era: number;
  /** Undefined for the first Era: it is there from the start. */
  start?: EraStart;
  faction?: Ref;
  /** How many technologies the faction begins with. */
  startingOnes?: number;
  /** What most of its technologies cost at least. */
  price?: number;
  isEmpty: boolean;
}

/** What all technologies of an Era share, said once. */
export function EraHeading({ era, start, faction, startingOnes, price, isEmpty }: EraHeadingProps) {
  const facts = [
    start && openingInWords(start, startingOnes),
    price !== undefined && `from ${science(price)}, rises with each`,
    isEmpty && "nothing here with these filters",
  ].filter(Boolean);
  return (
    <div className={styles.heading}>
      <strong>Era {era}</strong>
      <span>{facts.join(" · ")}</span>
      {start && faction && <Brings start={start} faction={faction} />}
    </div>
  );
}

/** What begins with an Era for a faction, beside its technologies. */
function Brings({ start, faction }: { start: EraStart; faction: Ref }) {
  const brings = start.brings.filter(({ onlyFor }) => onlyFor.length === 0 || onlyFor.some((one) => one.key === faction.key));
  if (brings.length === 0) return null;
  const parts = brings.flatMap(({ thing, effects }) =>
    // A unit or a District has a page of its own that says what it does.
    effects.length > 0 ? effects.map((line) => <GameText text={line.text} />) : [<ThingLink thing={thing} />],
  );
  return (
    <details className={styles.brings}>
      <summary>Era {start.era} brings</summary>
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 && " · "}
          {part}
        </span>
      ))}
    </details>
  );
}
