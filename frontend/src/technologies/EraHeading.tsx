import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { technologies } from "@/game/plan/planWords";
import type { EraStart } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import { GroupHeading } from "@/parts/GroupHeading";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./EraHeading.module.css";
import { Science } from "./Science";

interface EraHeadingProps {
  era: number;
  /** How many of its technologies are in the list. */
  amount: number;
  /** Undefined for the first Era: it is there from the start. */
  start?: EraStart;
  /** What most of its technologies cost at least. */
  price?: number;
  /** For a reader who has said how many technologies they have. Undefined while the Era is not open for them. */
  nextPrice?: number;
  /** So many more that reader needs before it opens. */
  missing?: number;
  /** How many of its technologies are in the plan. */
  planned?: number;
  /** For the first Era that the plan does not open: so many more it would need. */
  short?: number;
  children?: ReactNode;
}

/** What all technologies of an Era share, said once. "How research works" says how to read it. */
export function EraHeading({ era, amount, start, price, nextPrice, missing, planned = 0, short, children }: EraHeadingProps) {
  const onPhone = useMedia(phone);
  const facts: ReactNode[] = [
    !onPhone && technologies(amount),
    ...(nextPrice !== undefined
      ? [<>your next one costs <Science amount={nextPrice} /></>]
      : [
          price !== undefined && <>from <Science amount={price} /></>,
          start && (onPhone ? `after ${start.technologies}` : `opens after ${technologies(start.technologies)}`),
          missing && `you need ${missing} more`,
        ]),
    planned > 0 && `${planned} in my plan`,
    short && (onPhone ? `plan ${short} short` : `my plan is ${short} short`),
  ];
  return (
    <GroupHeading
      title={`Era ${era}`}
      note={
        <span className={styles.facts}>
          {facts.map((fact, index) => fact && <span key={index}>{fact} </span>)}
        </span>
      }
    >
      {children}
    </GroupHeading>
  );
}

interface EraExtrasProps {
  era: number;
  /** What begins with the Era for the chosen faction, beside its technologies. */
  brings: EraStart["brings"];
  /** Undefined when there is nothing to add. */
  onAddAll?: () => void;
}

/** What an Era has for a faction that is planned. */
export function EraExtras({ era, brings, onAddAll }: EraExtrasProps) {
  return (
    <div className={styles.extras}>
      {brings.length > 0 && <Brings era={era} brings={brings} />}
      {onAddAll && (
        <button className="link" aria-label={`Add all of Era ${era}`} onClick={onAddAll}>
          Add all to my plan
        </button>
      )}
    </div>
  );
}

function Brings({ era, brings }: Pick<EraExtrasProps, "era" | "brings">) {
  const parts = brings.flatMap(({ thing, effects }) =>
    // A unit or a District has a page of its own that says what it does.
    effects.length > 0 ? effects.map((line) => <GameText text={line.text} />) : [<ThingLink thing={thing} />],
  );
  return (
    <details className={styles.brings}>
      <summary>Era {era} brings</summary>
      <ul>
        {parts.map((part, index) => (
          <li key={index}>{part}</li>
        ))}
      </ul>
    </details>
  );
}
