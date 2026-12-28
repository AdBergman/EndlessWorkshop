import { GameText } from "@/game/GameText";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { science } from "@/game/plan/words";
import type { EraStart } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import { openingInWords } from "./words";
import styles from "./EraHeading.module.css";

interface EraHeadingProps {
  era: number;
  /** Undefined for the first Era: it is there from the start. */
  start?: EraStart;
  faction?: Named;
  /** How many technologies the faction begins with. */
  startingOnes?: number;
  /** What most of its technologies cost at least. */
  price?: number;
  /** For a reader who has said how many technologies they have. Undefined while the Era is not open for them. */
  nextPrice?: number;
  /** In place of its technologies, when the filters leave none. */
  nothing?: string;
  /** How many of its technologies are in the plan. */
  planned?: number;
  onAddAll?: () => void;
}

/** What all technologies of an Era share, said once. */
export function EraHeading(props: EraHeadingProps) {
  const { era, start, faction, startingOnes, price, nextPrice, nothing, planned = 0, onAddAll } = props;
  const facts = [
    ...(nextPrice !== undefined
      ? [`your next one: ${science(nextPrice)}`]
      : [start && openingInWords(start, startingOnes), price !== undefined && `from ${science(price)}, rises with each`]),
    planned > 0 && `${planned} in the plan`,
    nothing,
  ].filter(Boolean);
  return (
    <div className={styles.heading}>
      <strong>Era {era}</strong>
      <span>{facts.join(" · ")}</span>
      {start && faction && <Brings start={start} faction={faction} />}
      {onAddAll && !nothing && (
        <button className="quiet" aria-label={`Add all of Era ${era}`} onClick={onAddAll}>
          Add all
        </button>
      )}
    </div>
  );
}

/** What begins with an Era for a faction, beside its technologies. */
function Brings({ start, faction }: { start: EraStart; faction: Named }) {
  const brings = start.brings.filter((one) => isFor(one, faction));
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
