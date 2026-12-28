import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { science } from "@/game/plan/words";
import type { EraStart } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import { GroupHeading } from "@/parts/GroupHeading";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./EraHeading.module.css";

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
  /** How many of its technologies are in the plan. */
  planned?: number;
  children?: ReactNode;
}

/** What all technologies of an Era share, said once. "How research works" says how to read it. */
export function EraHeading({ era, amount, start, price, nextPrice, planned = 0, children }: EraHeadingProps) {
  const onPhone = useMedia(phone);
  const facts = [
    ...(nextPrice !== undefined
      ? [`your next one: ${science(nextPrice)}`]
      : [start && `${onPhone ? "" : "opens "}after ${start.technologies} technologies`, price !== undefined && `from ${science(price)}`]),
    planned > 0 && `${planned} in the plan`,
  ].filter(Boolean);
  return (
    <GroupHeading title={`Era ${era}`} amount={amount} note={facts.join(" · ")}>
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
        <button className="quiet" aria-label={`Add all of Era ${era}`} onClick={onAddAll}>
          Add all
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
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 && " · "}
          {part}
        </span>
      ))}
    </details>
  );
}
