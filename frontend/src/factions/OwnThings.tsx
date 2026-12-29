import { Fragment } from "react";
import type { MajorFactionAnswer, PriceRule } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Kind } from "@/game/types";
import { signed } from "@/game/words";
import { Rows } from "./Rows";
import styles from "./OwnThings.module.css";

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
  return how === "share" ? `${signed(Math.round(amount * 1000) / 10)}%` : signed(amount);
}

export const OwnSeats = ({ seats }: { seats: MajorFactionAnswer["ownSeats"] }) => (
  <Rows rows={seats.map(({ name, text }) => ({ title: name, content: text }))} />
);
