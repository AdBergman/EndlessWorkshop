import { PlaceLink } from "@/app/PlaceLink";
import type { MajorFactionAnswer, UnitRow } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { numberInWords } from "@/game/words";
import { gaugePlace } from "./parts";

interface WhenProps {
  unit: UnitRow;
  faction: Pick<MajorFactionAnswer, "startsWith" | "gauges">;
  /** The faction has another page than this one, so its gauge does not stand here. */
  isElsewhere?: boolean;
  /** The place of a gauge whose name stands before it in the row: only the number of its step is said. */
  named?: string;
}

type Gauges = MajorFactionAnswer["gauges"];

/** The step of a gauge that opens a unit. */
export const stepFor = ({ key }: Ref, gauges: Gauges) =>
  gauges
    .flatMap(({ name, unit, steps }, index) => steps.map(({ at, opens }) => ({ place: gaugePlace(index), name, unit, at, opens })))
    .find(({ opens }) => opens.some((one) => one.key === key));

/** From when on it can be had: "from the start", "Era 2, and one at the start", or the step of a gauge that opens it. */
export function When({ unit: { ref, fromTheStart, era }, faction: { startsWith, gauges }, isElsewhere, named }: WhenProps) {
  if (fromTheStart) return "from the start";
  const atTheStart = startsWith.filter(({ key }) => key === ref.key).length;
  const andAtTheStart = atTheStart > 0 && `, and ${atTheStart === 1 ? "one" : atTheStart} at the start`;
  if (era) {
    return (
      <>
        Era {era}
        {andAtTheStart}
      </>
    );
  }
  const step = stepFor(ref, gauges);
  const words = step && `${step.place === named ? "" : `${step.name}, `}${numberInWords(step.at)}${step.unit ? ` ${step.unit}` : ""}`;
  return (
    <>
      {!step ? "no fixed Era" : isElsewhere ? words : <PlaceLink id={step.place}>{words}</PlaceLink>}
      {andAtTheStart}
    </>
  );
}
