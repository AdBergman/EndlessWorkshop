import type { TreatiesAnswer, Treaty, TreatyPrice } from "@/game/factionTypes";
import { numberInWords } from "../words";
import type { TreatyGroup } from "./treatyList";
import { changeInWords, endsOfPrice, lowestOpinionFor } from "./words";
import styles from "./TreatyPrices.module.css";

interface TreatyPricesProps {
  treaty: Treaty;
  group: TreatyGroup;
  answer: Pick<TreatiesAnswer, "lowestOpinion" | "highestOpinion">;
  sharedChanges: string[];
}

/** What it costs to propose and to cancel a treaty, without what the heading of its group says. */
export function TreatyPrices({ treaty, group, answer, sharedChanges }: TreatyPricesProps) {
  const { toPropose, toCancel } = treaty;
  const price = (label: string, amount: TreatyPrice) => {
    const ends = endsOfPrice(amount, lowestOpinionFor(treaty, answer), answer.highestOpinion);
    const own = amount.changes.filter(({ text }) => !sharedChanges.includes(text));
    return (
      <div>
        <dt>{label}</dt>
        <dd>
          <strong>
            {numberInWords(amount.base)} {amount.paidIn.name}
          </strong>
          {ends && <small>{ends}</small>}
          {own.map((change) => (
            <small key={change.text}>{changeInWords(change)}</small>
          ))}
        </dd>
      </div>
    );
  };
  const [isFree, isFreeToCancel] = [toPropose, toCancel].map((one) => one?.highest === 0);
  return (
    <>
      {isFree && !group.isFreeToPropose && <p>Free</p>}
      {(!isFree || (toCancel && !isFreeToCancel)) && (
        <dl className={styles.prices}>
          {!isFree && price("To propose", toPropose)}
          {toCancel && !isFreeToCancel && price("To cancel", toCancel)}
        </dl>
      )}
      {isFreeToCancel && <p className="muted">Free to cancel</p>}
      {!toCancel && !group.isForever && <p className="muted">Cannot be cancelled</p>}
    </>
  );
}
