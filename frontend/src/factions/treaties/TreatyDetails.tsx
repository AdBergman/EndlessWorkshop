import type { TreatiesAnswer, Treaty } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { ForModders, Facts, OpenedList, OpenedSection } from "@/parts/Opened";
import { endsInWords, opinionsInWords, pricesInWords, tributeInWords, type PriceLine } from "./words";

interface TreatyDetailsProps {
  treaty: Treaty;
  answer: TreatiesAnswer;
  /** What changes every price stands under the table. */
  sharedChanges: string[];
}

/** Under the row of a treaty: what follows from it, and how its prices change. */
export function TreatyDetails({ treaty, answer, sharedChanges }: TreatyDetailsProps) {
  const { effects, opinions, ends, tribute, notCertain, truce } = treaty;
  const { toPropose, toRevoke } = pricesInWords(treaty, answer, sharedChanges);
  const lines = opinionsInWords(opinions);
  // The row has the right amount alone.
  const corrected = effects.filter(({ really }) => really);
  const hasMore = corrected.length + lines.length + ends.length + notCertain.length > 0 || !!tribute || !!truce;
  return (
    <>
      <div>
        {corrected.length > 0 && (
          <OpenedSection title="Not what the tooltip says">
            <EffectLines effects={corrected} />
          </OpenedSection>
        )}
        {lines.length > 0 && (
          <OpenedSection title="What people think of it">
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
          <OpenedSection title="What it ends">
            <OpenedList>
              {truce && <li>The war. The truce after it has {truce} turns</li>}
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
        {!hasMore && <p className="muted">Nothing else follows from it.</p>}
      </div>
      <div>
        {/* The row has the amounts. Here stands what changes them. */}
        <Facts
          facts={[
            ["To propose", toPropose.notes.length > 0 && <Price key="propose" price={toPropose} />],
            ["To revoke", toRevoke.notes.length > 0 && <Price key="revoke" price={toRevoke} />],
          ]}
        />
        <ForModders thing={treaty} />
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
