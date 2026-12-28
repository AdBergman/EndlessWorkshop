import { Fragment } from "react";
import type { ExplainedRef, MajorFactionAnswer, PriceRule } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import type { Kind } from "@/game/types";
import styles from "./OwnThings.module.css";
import rows from "./rows.module.css";

/** What changes a price, for names that also belong to something else: "Necrophage, a population". */
const kinds: Partial<Record<Kind, string>> = {
  councilorEffect: "a councilor",
  population: "a population",
  status: "a status",
  technology: "a technology",
  trait: "a trait",
};

/** The game's rules as sentences. */
export function OwnPrices({ prices }: { prices: PriceRule[] }) {
  return (
    <ul className={styles.prices}>
      {prices.map(({ text, changedBy }) => (
        <li key={text}>
          {text}
          {changedBy.length > 0 && (
            <span className="muted">
              {" "}
              Changed by{" "}
              {changedBy.map((change, index) => (
                <Fragment key={change.by.key}>
                  {index > 0 && ", "}
                  <ThingLink thing={change.by} /> ({[kinds[change.by.kind], howMuch(change)].filter(Boolean).join(", ")})
                </Fragment>
              ))}
              .
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function howMuch({ how, amount }: PriceRule["changedBy"][number]): string {
  if (amount === null || how === "other") return "by how much is not known";
  if (how === "times") return `× ${amount}`;
  const number = how === "share" ? `${Math.abs(Math.round(amount * 1000) / 10)}%` : `${Math.abs(amount)}`;
  return `${amount < 0 ? "−" : "+"}${number}`;
}

export function OwnSeats({ seats }: { seats: MajorFactionAnswer["ownSeats"] }) {
  return (
    <dl className={rows.rows}>
      {seats.map(({ name, text }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function OwnWords({ words }: { words: ExplainedRef[] }) {
  return (
    <div className={styles.words}>
      {words.map(({ ref, text }) => (
        <div key={ref.key}>
          <h4>{ref.name}</h4>
          {text && (
            <p>
              <GameText text={text} />
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
