import { PlaceLink } from "@/app/PlaceLink";
import type { MajorFactionAnswer, UnitRow } from "@/game/factionTypes";
import { numberInWords } from "@/game/words";
import { gaugePlace } from "./parts";

interface WhenProps {
  unit: UnitRow;
  faction: Pick<MajorFactionAnswer, "startsWith" | "gauges">;
  /** The faction has another page than this one, so its gauge does not stand here. */
  isElsewhere?: boolean;
}

/** From when on it can be had: "from the start", "Era 2, and one at the start", or the step of a gauge that opens it. */
export function When({ unit: { ref, fromTheStart, era }, faction: { startsWith, gauges }, isElsewhere }: WhenProps) {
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
  const [step] = gauges.flatMap(({ name, unit, steps }, index) =>
    steps
      .filter(({ opens }) => opens.some(({ key }) => key === ref.key))
      .map(({ at }) => ({ place: gaugePlace(index), words: `${name}, ${numberInWords(at)}${unit ? ` ${unit}` : ""}` })),
  );
  return (
    <>
      {!step ? "no fixed Era" : isElsewhere ? step.words : <PlaceLink id={step.place}>{step.words}</PlaceLink>}
      {andAtTheStart}
    </>
  );
}
