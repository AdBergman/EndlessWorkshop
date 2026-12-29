import { Fragment } from "react";
import styles from "./GrowingPrice.module.css";
import { firstPriceInWords } from "./price";
import { ShortPrice } from "./ShortPrice";
import type { Cost } from "./types";

interface GrowingPriceProps {
  costs: Cost[];
  /** "30 Corpses, +30 per Feedhole" in one line of words, where it is no column of a table. */
  inOneLine?: true;
}

/** What the first one costs, and under it what makes the next ones dearer. The details on Cities have the whole rule. */
export function GrowingPrice({ costs, inOneLine }: GrowingPriceProps) {
  if (costs.length === 0) return <span className="muted">No price</span>;
  const growing = costs.filter((cost) => cost.grows && cost.grows.by.length > 0);
  const parts = growing.flatMap(({ grows, currency }) =>
    // With two prices each part says which of them it raises.
    grows!.by.map(({ amount, per }) => `+${amount}${growing.length > 1 ? ` ${currency.name}` : ""} per ${per}`),
  );
  if (inOneLine) return [...costs.map(firstPriceInWords), ...parts].join(", ");
  return (
    <>
      <ShortPrice costs={costs} className={styles.lines} />
      {parts.length > 0 && (
        <small className={styles.parts}>
          {parts.map((part, index) => (
            <Fragment key={part}>
              {index > 0 && " "}
              <span>
                {part}
                {index < parts.length - 1 && ","}
              </span>
            </Fragment>
          ))}
        </small>
      )}
    </>
  );
}
