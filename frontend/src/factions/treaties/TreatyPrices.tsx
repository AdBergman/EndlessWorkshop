import type { TreatiesAnswer, Treaty } from "@/game/factionTypes";
import type { TreatyGroup } from "./treatyList";
import { pricesInWords } from "./words";
import styles from "./TreatyPrices.module.css";

interface TreatyPricesProps {
  treaty: Treaty;
  group: TreatyGroup;
  answer: Pick<TreatiesAnswer, "lowestOpinion" | "highestOpinion">;
  sharedChanges: string[];
}

/** What it costs to propose and to revoke a treaty, without what the heading of its group says. */
export function TreatyPrices({ treaty, group, answer, sharedChanges }: TreatyPricesProps) {
  const { toPropose, toRevoke } = pricesInWords(treaty, answer, sharedChanges);
  const paid = [toPropose, toRevoke].filter(({ label }) => label);
  return (
    <>
      {!toPropose.label && !group.isFreeToPropose && <p>{toPropose.amount}</p>}
      {paid.length > 0 && (
        <dl className={styles.prices}>
          {paid.map(({ label, amount, notes }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <strong>{amount}</strong>
                {notes.map((note) => (
                  <small key={note}>{note}</small>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {!toRevoke.label && !group.isForever && <p className="muted">{toRevoke.amount}</p>}
    </>
  );
}
