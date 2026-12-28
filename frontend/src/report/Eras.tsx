import { NotKnown } from "@/game/NotKnown";
import { DataTable, type Column } from "@/parts/DataTable";
import { beginOfEra } from "./empires";
import { EmpireLabel } from "./EmpireLabel";
import type { NamedEmpire } from "./Overview";
import styles from "./ReportPage.module.css";

/** The turn on which each empire came into each Era. The first one is there from the start. */
export function Eras({ empires }: { empires: NamedEmpire[] }) {
  // Up to the last one that somebody reached.
  const last = Math.max(1, ...empires.map(({ lastEra, eraTurns }) => lastEra ?? eraTurns.findLastIndex((turn) => turn)));
  const eras = Array.from({ length: last - 1 }, (_, index) => index + 2);
  const columns: Column<NamedEmpire>[] = [
    { id: "empire", title: "Empire", cell: ({ name }) => <EmpireLabel empire={name} /> },
    ...eras.map(
      (era): Column<NamedEmpire> => ({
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
          <div className={styles.table}>
            <DataTable label="The turn on which each Era began" compact columns={columns} rows={empires} rowKey={({ index }) => `${index}`} empty="" />
          </div>
          <small>The turn. – means never.</small>
        </>
      )}
    </section>
  );
}

function Turn({ turn }: { turn: number | null }) {
  if (turn === null) return <NotKnown />;
  if (turn > 0) return turn;
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="heard">never</span>
    </>
  );
}
