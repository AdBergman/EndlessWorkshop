import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { technologies } from "@/game/plan/planWords";
import type { EraStart } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import { GroupHeading } from "@/parts/GroupHeading";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./EraHeading.module.css";
import { InScience } from "./InScience";

interface EraHeadingProps {
  era: number;
  /** How many of its technologies are in the list. */
  amount: number;
  /** Undefined for the first Era: it is there from the start. */
  start?: EraStart;
  /** What most of its technologies cost a reader who has said how many they have. Undefined while the Era is not open for them. */
  nextPrice?: number;
  /** So many more that reader needs before it opens. */
  missing?: number;
  /** How many of its technologies are in the plan. */
  planned?: number;
  /** For the first Era that the plan does not open: so many more it would need. */
  short?: number;
  /** One of them says for all what the prices do. */
  saysPrices?: boolean;
  children?: ReactNode;
}

/** What all technologies of an Era share, said once. "How research works" says how to read it. */
export function EraHeading({ era, amount, start, nextPrice, missing, planned = 0, short, saysPrices, children }: EraHeadingProps) {
  const onPhone = useMedia(phone);
  const facts: ReactNode[] = [
    // Two of these are all that a phone has room for.
    !(onPhone && start) && technologies(amount),
    ...(nextPrice !== undefined
      ? [<>next price <InScience amount={nextPrice} /></>]
      : [
          start && `${onPhone ? "" : "unlocks "}after ${technologies(start.technologies)}`,
          missing && `${missing} more needed`,
        ]),
    planned > 0 && `${planned} in the plan`,
    short && `${missing ? "plan: " : ""}${short} more needed`,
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

interface EraExtrasProps {
  era: number;
  /** What begins with the Era for the chosen faction, beside its technologies. */
  brings: EraStart["brings"];
  /** At the right end: what can be done with all of its rows. */
  children?: ReactNode;
}

/** What an Era has for a faction that is planned. */
export function EraExtras({ era, brings, children }: EraExtrasProps) {
  return (
    <div className={styles.extras}>
      {brings.length > 0 && <Brings era={era} brings={brings} />}
      {children && <div className={styles.doing}>{children}</div>}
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
      <summary>Effects of Era {era}</summary>
      <ul>
        {parts.map((part, index) => (
          <li key={index}>{part}</li>
        ))}
      </ul>
    </details>
  );
}
