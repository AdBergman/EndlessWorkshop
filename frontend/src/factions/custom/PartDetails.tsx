import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import { GameText } from "@/game/GameText";
import { ForModders, OpenedList, OpenedSection } from "@/parts/Opened";
import { AllEffects } from "../Traits";
import { isAmong } from "../words";
import { ByKind } from "./ByKind";
import type { Affinity, OwnFaction } from "./ownFaction";
import type { PartForSale } from "./partsForSale";
import { withTheFactions } from "./words";

interface PartDetailsProps {
  part: PartForSale;
  own: OwnFaction;
}

/** Under the row of a part: of an affinity all that comes and goes with it, of the others what the file leaves open. */
export function PartDetails({ part, own }: PartDetailsProps) {
  const { ref, affinity, units, battleAffinity, people, trait } = part;
  const from = useWhereFrom();
  return (
    <>
      <div>
        {affinity ? <OfAffinity affinity={affinity} own={own} /> : !people && <NotCertain {...part} />}
      </div>
      <div>
        <p>
          <Link to={addressOf(ref)} state={{ thing: ref, from } satisfies StepToThing}>
            {affinity ? `The page of the ${ref.name}` : `${ref.name} in the Codex`}
          </Link>
        </p>
        {/* As the data has it: an affinity goes by the name of its faction there. */}
        <ForModders thing={{ ...(affinity ?? units ?? battleAffinity ?? people ?? trait), ref }} />
      </div>
    </>
  );
}

/** What the words of the game promise and its file does not say. */
function NotCertain({ battleAffinity, trait }: PartForSale) {
  const said = trait?.onlySaid ?? [];
  if (said.length === 0 && (!battleAffinity || battleAffinity.faction)) return <p className="muted">The row says all that the game's file has of it.</p>;
  return (
    <OpenedSection title="Not known">
      <OpenedList>
        {said.map(({ words, closedFor }) => (
          <li key={words}>
            The game adds “{words}”, but in the file only the affinity of {withTheFactions(closedFor)} closes it. With another affinity: Not known.
          </li>
        ))}
        {battleAffinity && <li>A quest gives it. Whether you can choose it is Not known.</li>}
      </OpenedList>
    </OpenedSection>
  );
}

function OfAffinity({ affinity, own }: { affinity: Affinity; own: OwnFaction }) {
  const { effects, opens, closes, remark } = affinity;
  const taken = own.traits.map(({ trait }) => trait.ref);
  const lacks = remark?.some(({ link }) => link && !isAmong(taken, link));
  return (
    <>
      <OpenedSection title="Effect">
        <AllEffects effects={effects} />
        {remark && (
          <p>
            <GameText text={remark} />
            {lacks && " Take them if you want them."}
          </p>
        )}
      </OpenedSection>
      <OpenedSection title="Unlocks">
        <ByKind things={opens.map((thing) => ({ thing }))} />
      </OpenedSection>
      <OpenedSection title="Not available">
        <ByKind things={closes} />
      </OpenedSection>
    </>
  );
}
