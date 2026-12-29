import type { Brought, EffectsAnswer, ThingAnswer } from "@/game/codexTypes";
import { EffectLines } from "@/game/GameText";
import { useExtra } from "@/game/load";
import { ThingLink } from "@/game/ThingLink";
import type { Kind, Ref } from "@/game/types";
import { SaysNothing } from "../SaysNothing";
import { NamesByKind, NamesInLine } from "@/game/NamesByKind";
import { Part } from "./Part";
import { useIsNamed } from "./rowAbove";
import { howItComes, whatItBrings, whomItReaches } from "./words";
import styles from "./rows.module.css";

/** Nothing else on the site says what these do, so it stands here. */
const withLines: Kind[] = ["ability", "councilorEffect", "partnerEffect", "status", "trait"];

/** Its own lines have those of the trait or the ability that it brings. */
const saysAllItself: Kind[] = ["partnerEffect"];

/** How a Notable gives them. */
const seats: Partial<Record<Kind, string>> = { councilorEffect: "As a councilor", partnerEffect: "As a companion" };

/** What comes with a thing. */
export function Brings({ thing: { ref, brings = [] } }: { thing: ThingAnswer }) {
  const isNamed = useIsNamed();
  const all = brings.filter(({ onlySpread }) => !onlySpread);
  const own = all.every((one) => Object.keys(one).length === 1) && isNamed(all.map(({ ref }) => ref)) ? [] : all;
  const spread = brings.filter(({ onlySpread }) => onlySpread);
  const hasLines = ({ ref: { kind } }: Brought) => withLines.includes(kind) && !saysAllItself.includes(ref.kind);
  const rows = own.filter(hasLines);
  const names = own.filter((one) => !hasLines(one));
  // Whether a status is bad stands only in the list of all, which is often there already: it is the list beside an ability.
  const statuses = useExtra<EffectsAnswer>(brings.some(({ ref }) => ref.kind === "status") ? "/effects" : undefined)?.effects;
  const statusOf = (thing: Ref) => statuses?.find((row) => row.ref.key === thing.key);
  const isBad = (thing: Ref) => statuses && !!statusOf(thing)?.negative;
  return (
    <>
      {own.length > 0 && (
        <Part title={whatItBrings(ref.kind, own)} count={ref.kind === "notable" ? undefined : own.length}>
          <ul className={styles.rows}>
            {rows.map((one) => (
              <Row key={one.ref.key} {...one} isBad={isBad(one.ref)} endsEarlier={statusOf(one.ref)?.endsEarlier} seat={ref.kind === "notable" ? seats[one.ref.kind] : undefined} />
            ))}
          </ul>
          {names.length > 0 && <NamesByKind things={names} of={ref.name} />}
        </Part>
      )}
      {spread.length > 0 && (
        <Part title="Spreads" count={spread.length} note={`To ${whomItReaches(spread[0].reaches ?? [], isBad(spread[0].ref))}, if the target has it already.`}>
          <NamesInLine things={spread} most={12} />
        </Part>
      )}
    </>
  );
}

interface RowProps extends Brought {
  isBad?: boolean;
  endsEarlier?: true;
  seat?: string;
}

function Row({ ref: thing, effects, onlyADraft, seat, isBad, ...how }: RowProps) {
  return (
    <li>
      <div>
        {seat && <small>{seat}</small>}
        <ThingLink thing={thing} />
        <small>{howItComes(how, isBad)}</small>
      </div>
      {effects ? <EffectLines effects={effects} /> : <SaysNothing onlyADraft={onlyADraft} />}
    </li>
  );
}
