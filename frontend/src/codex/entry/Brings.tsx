import type { Brought, ThingAnswer } from "@/game/codexTypes";
import { EffectLines } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import type { Kind } from "@/game/types";
import { SaysNothing } from "../SaysNothing";
import { NamesByKind, NamesInLine } from "./NamesByKind";
import { Part } from "./Part";
import { howItComes, whatItBrings, whomItReaches } from "./words";
import styles from "./rows.module.css";

/** Nothing else on the site says what these do, so it stands here. */
const withLines: Kind[] = ["ability", "councilorEffect", "partnerEffect", "status", "trait"];

/** How a Notable gives them. */
const seats: Partial<Record<Kind, string>> = { councilorEffect: "As a councilor", partnerEffect: "As a companion" };

/** What comes with a thing. */
export function Brings({ thing: { ref, brings = [] } }: { thing: ThingAnswer }) {
  const own = brings.filter(({ onlySpread }) => !onlySpread);
  const spread = brings.filter(({ onlySpread }) => onlySpread);
  const rows = own.filter(({ ref }) => withLines.includes(ref.kind));
  const names = own.filter(({ ref }) => !withLines.includes(ref.kind));
  return (
    <>
      {own.length > 0 && (
        <Part title={whatItBrings(ref.kind, own)} count={ref.kind === "notable" ? undefined : own.length}>
          <ul className={styles.rows}>
            {rows.map((one) => (
              <Row key={one.ref.key} {...one} seat={ref.kind === "notable" ? seats[one.ref.kind] : undefined} />
            ))}
          </ul>
          {names.length > 0 && <NamesByKind things={names} of={ref.name} />}
        </Part>
      )}
      {spread.length > 0 && (
        <Part title="What it spreads" count={spread.length} note={`To ${whomItReaches(spread[0].reaches ?? [])}, if the target has it already.`}>
          <NamesInLine things={spread} most={12} />
        </Part>
      )}
    </>
  );
}

function Row({ ref: thing, effects, onlyADraft, seat, ...how }: Brought & { seat?: string }) {
  return (
    <li>
      <div>
        {seat && <small>{seat}</small>}
        <ThingLink thing={thing} />
        <small>{howItComes(how)}</small>
      </div>
      {effects ? <EffectLines effects={effects} /> : <SaysNothing onlyADraft={onlyADraft} />}
    </li>
  );
}
