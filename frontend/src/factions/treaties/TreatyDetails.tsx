import type { TreatiesAnswer, Treaty } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Facts, ForModders, OpenedList, OpenedSection, ValuesInFiles } from "@/game/Opened";
import styles from "./TreatyDetails.module.css";
import { endsInWords, opinionsInWords, pricesInWords, tributeInWords, type PriceLine } from "./words";

interface TreatyDetailsProps {
  treaty: Treaty;
  answer: TreatiesAnswer;
  /** What changes every price stands under the table. */
  sharedChanges: string[];
}

/** Under the row of a treaty: what follows from it, and how its prices change. */
export function TreatyDetails({ treaty, answer, sharedChanges }: TreatyDetailsProps) {
  const { opinions, ends, tribute, notCertain, truce } = treaty;
  const { toPropose, toRevoke } = pricesInWords(treaty, answer, sharedChanges);
  const lines = opinionsInWords(opinions);
  const hasMore = lines.length + ends.length + notCertain.length > 0 || !!tribute || !!truce;
  const canChange = toPropose.notes.length + toRevoke.notes.length > 0;
  // The row has the amounts. Here stands what changes them.
  const prices = (
    <Facts
      facts={[
        ["Propose", toPropose.notes.length > 0 && <Price key="propose" price={toPropose} />],
        ["Revoke", toRevoke.notes.length > 0 && <Price key="revoke" price={toRevoke} />],
      ]}
    />
  );
  return (
    <>
      <div>
        {lines.length > 0 && (
          <OpenedSection title="Public opinion">
            <OpenedList>
              {lines.map((words) => (
                <li key={words}>{words}</li>
              ))}
            </OpenedList>
          </OpenedSection>
        )}
        {tribute && (
          <OpenedSection title="Tribute">
            <p>{tributeInWords(tribute)}</p>
          </OpenedSection>
        )}
        {(ends.length > 0 || truce) && (
          <OpenedSection title="Ends">
            <OpenedList>
              {truce && <li>The war, with a truce of {truce} turns after it</li>}
              {ends.map((other) => (
                <li key={other.key}>
                  <GameText text={endsInWords(other)} />
                </li>
              ))}
            </OpenedList>
          </OpenedSection>
        )}
        {notCertain.length > 0 && (
          <OpenedSection title="Not certain">
            <OpenedList>
              {notCertain.map((words) => (
                <li key={words}>{words}</li>
              ))}
            </OpenedList>
          </OpenedSection>
        )}
        {!hasMore && canChange && <OpenedSection title="Price changes">{prices}</OpenedSection>}
        <ValuesInFiles thing={treaty} />
      </div>
      <div>
        {hasMore && prices}
        {treaty.alsoCalled && <p className={`muted ${styles.alsoCalled}`}>{treaty.alsoCalled}</p>}
        <ForModders thing={treaty} valuesAreApart />
      </div>
    </>
  );
}

/** The amount, and under it at which opinion it is another one, and what else changes it. */
const Price = ({ price: { amount, notes } }: { price: PriceLine }) => (
  <>
    {amount}
    {notes.map((note) => (
      <div key={note} className="muted">
        {note}
      </div>
    ))}
  </>
);
