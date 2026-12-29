import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { technologies } from "@/game/technologies/words";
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
  /** One of them says for all what the prices do. */
  saysPrices?: boolean;
  children?: ReactNode;
}

/** What all technologies of an Era share, said once. "How research works" says how to read it. */
export function EraHeading({ era, amount, start, saysPrices, children }: EraHeadingProps) {
  const onPhone = useMedia(phone);
  const facts: ReactNode[] = [
    // Two of these are all that a phone has room for.
    !(onPhone && start) && technologies(amount),
    start && `${onPhone ? "" : "unlocks "}after ${technologies(start.technologies)}`,
    saysPrices && !onPhone && <span className={styles.sentence}>Each technology you research makes the next one dearer.</span>,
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

/** What begins with an Era for the chosen faction, beside its technologies. */
export function Brings({ era, brings }: { era: number; brings: EraStart["brings"] }) {
  const parts = brings.flatMap(({ thing, effects }) =>
    // A unit or a District has a page of its own that says what it does.
    effects.length > 0 ? effects.map((line) => <GameText text={line.text} />) : [<ThingLink thing={thing} />],
  );
  return (
    <details className={styles.brings}>
      <summary>Effects of Era {era}</summary>
      <ul>
        {parts.map((part, index) => (
          <li key={index}>{part}</li>
        ))}
      </ul>
    </details>
  );
}
