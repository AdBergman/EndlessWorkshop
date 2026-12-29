import type { Building } from "@/game/cityTypes";
import { useFactions, whoHas } from "@/game/forWhom";
import { GameLine } from "@/game/GameText";
import type { Text } from "@/game/types";

/** What a faction has in the place of a building everybody else has: "Last Lords: +4 Dust instead of +4 Food". */
export function Versions({ of, versions }: { of: Building; versions: Building[] }) {
  const factions = useFactions(versions);
  return versions.map((version) => (
    <div key={version.ref.key} className="muted">
      {whoHas(version.onlyFor, factions)}: <Difference version={version} common={of} />
    </div>
  ));
}

/** Only the lines that are not the same. */
export function Difference({ version, common }: { version: Building; common: Building }) {
  const [own, others] = [version, common].map(({ effects }) => effects.map((line) => line.text));
  const instead = without(others, own);
  return (
    <>
      <Lines lines={without(own, others)} />
      {instead.length > 0 && <> instead of <Lines lines={instead} /></>}
    </>
  );
}

const without = (lines: Text[], others: Text[]) => {
  const known = others.map((line) => JSON.stringify(line));
  return lines.filter((line) => !known.includes(JSON.stringify(line)));
};

const Lines = ({ lines }: { lines: Text[] }) =>
  lines.map((line, index) => (
    <span key={index}>
      {index > 0 && ", "}
      <GameLine text={line} />
    </span>
  ));
