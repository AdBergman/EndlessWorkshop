import { useState } from "react";
import { useAddress, useStep } from "@/app/useAddress";
import { DataTable } from "@/parts/DataTable";
import { Opened } from "@/parts/Opened";
import { sorted, sortingFrom } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { useOpenedAt } from "@/parts/useOpened";
import { empireColumns, type EmpireRow } from "./empireColumns";
import { EmpireDetails } from "./EmpireDetails";
import { turnOf, type EmpireName } from "./empires";
import { Eras } from "./Eras";
import { HowItEnded } from "./HowItEnded";
import { setLoadedReport } from "./loadedReport";
import { OverTheTurns } from "./OverTheTurns";
import { measures } from "./readReport";
import { Match, ReportFrame } from "./ReportFrame";
import type { TabProps } from "./tabs";
import styles from "./ReportPage.module.css";

/** How it went: every empire on one turn, the lines of all of them under it, and how the game ended. */
export function Overview({ report, names, you, frame }: TabProps) {
  const { params, adjust } = useAddress();
  const { empires } = report;
  const played = empires.flatMap(({ turns }) => turns.map(({ turn }) => turn).filter((turn) => turn > 0));
  const last = Math.max(1, ...played);
  const first = Math.min(last, ...played);
  const [turn, setTurn] = useState(last);
  const [pointedAt, setPointedAt] = useState<string>();

  const rows = empires.map((empire): EmpireRow => {
    const name = names.get(empire.index)!;
    return { ...empire, ref: { key: `${empire.index}`, name: name.name }, name, now: turnOf(empire, turn) };
  });
  const opened = useOpenedAt(useStep(), rows);
  const { shown } = opened;
  const columns = empireColumns(turn, opened.open);
  const asked = sortingFrom(params.get("sort"));
  const sorting = columns.some(({ id }) => id === asked?.column) ? asked! : { column: "score", down: true };
  const sortBy = (sort: string) => adjust({ sort: sort === "-score" ? null : sort });
  const measure = measures.find((one) => one === sorting.column) ?? "score";
  const turns = { first, last, turn, onTurn: setTurn };
  return (
    <ReportFrame {...frame} title={titleOf(names, you, empires.length)} inLine={<Match loaded={frame.loaded} />} whole={<TakeAlong name="empires" table="The empires" withoutKeys />}>
      {/* The line of an empire stands out while the reader points at its row. */}
      <div
        onPointerOver={({ target }) => setPointedAt((target as Element).closest<HTMLElement>("tr[data-key]")?.dataset.key)}
        onPointerLeave={() => setPointedAt(undefined)}
      >
        <DataTable
          label="The empires"
          columns={columns}
          rows={sorted(sorted(rows, columns, { column: "score", down: true }), columns, sorting)}
          rowKey={({ ref }) => ref.key}
          sorting={sorting}
          onSort={sortBy}
          openKey={shown?.ref.key}
          opened={
            <Opened kind="Empire" opened={opened} inPlaces={2} hidesKey>
              {shown && <EmpireDetails key={shown.index} {...turns} empire={shown} report={report} onIsMine={() => setLoadedReport({ ...frame.loaded, you: shown.index })} />}
            </Opened>
          }
          empty=""
        />
      </div>
      <OverTheTurns {...turns} report={report} names={names} you={you} measure={measure} onMeasure={(next) => sortBy(`-${next}`)} strong={pointedAt} />
      <div className={styles.blocks}>
        <Eras empires={rows} />
        <HowItEnded report={report} names={names} />
      </div>
      <p className={styles.lacks}>The report holds no parts of the score, no wars, no wonders and no quests.</p>
    </ReportFrame>
  );
}

/** "Necrophage and 7 others". */
function titleOf(names: Map<number, EmpireName>, you: number, amount: number): string {
  const mine = names.get(you);
  if (!mine) return amount === 1 ? "1 empire" : `${amount} empires`;
  const others = amount - 1;
  return others > 0 ? `${mine.name} and ${others} ${others === 1 ? "other" : "others"}` : mine.name;
}
