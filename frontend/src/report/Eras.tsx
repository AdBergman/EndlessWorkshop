import { NotKnown } from "@/game/NotKnown";
import { DataTable, type Column } from "@/parts/DataTable";
import { Notes } from "@/parts/HowItWorks";
import { beginOfEra } from "./empires";
import { EmpireLabel } from "./EmpireLabel";
import { Never } from "./Never";
import type { EmpireRow } from "./empireColumns";

/** The turn on which each empire came into each Era. The first one is there from the start. */
export function Eras({ empires: rows }: { empires: EmpireRow[] }) {
  const scoreAtTheEnd = ({ turns }: EmpireRow) => turns.at(-1)?.score ?? -Infinity;
  const empires = rows.toSorted((one, other) => scoreAtTheEnd(other) - scoreAtTheEnd(one) || 0);
  // Up to the last one that somebody reached.
  const last = Math.max(1, ...empires.map(({ lastEra, eraTurns }) => lastEra ?? eraTurns.findLastIndex((turn) => turn)));
  const eras = Array.from({ length: last - 1 }, (_, index) => index + 2);
  const columns: Column<EmpireRow>[] = [
    { id: "empire", title: "Empire", cell: ({ name }) => <EmpireLabel empire={name} /> },
    ...eras.map(
      (era): Column<EmpireRow> => ({
        id: `era-${era}`,
        title: `Era ${era}`,
        numeric: true,
        place: "value",
        cell: (empire) => <Turn turn={beginOfEra(empire, era)} />,
      }),
    ),
  ];
  return (
    <section>
      <h2>When each Era began</h2>
      {eras.length === 0 ? (
        <p>Nobody came out of Era 1.</p>
      ) : (
        <>
          <DataTable label="The turn on which each Era began" columns={columns} rows={empires} rowKey={({ index }) => `${index}`} empty="" />
          <Notes>
            <p>The turn. – means never.</p>
          </Notes>
        </>
      )}
    </section>
  );
}

function Turn({ turn }: { turn: number | null }) {
  if (turn === null) return <NotKnown />;
  return turn || <Never />;
}
