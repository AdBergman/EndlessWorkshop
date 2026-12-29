import { NothingFound } from "@/game/NothingFound";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { sorted, sortingFrom } from "@/parts/sorted";
import { phone, useMedia } from "@/parts/useMedia";
import { inWords, type EmpireName } from "./empires";
import { Never } from "./Never";
import { turnsIn, type TechnologyRow } from "./researched";
import { notToday, TechnologyName, type TableProps } from "./TechnologyName";
import styles from "./ReportPage.module.css";

export const tableOfAll = "Technologies of all empires";

interface OfAllEmpiresProps extends TableProps {
  rows: TechnologyRow[];
  empires: [number, EmpireName][];
  you: number;
  sort: string | null;
  onSort: (sort: string) => void;
}

/** A row for each technology, and in it the turn of every empire. */
export function OfAllEmpires({ rows, empires, you, question, openKey, opened, isKnown, sort, onSort, onOpen }: OfAllEmpiresProps) {
  const onPhone = useMedia(phone);
  const asked = turnsIn(question);
  const columns: Column<TechnologyRow>[] = [
    {
      id: "name",
      title: "Technology",
      wraps: 170,
      sortValue: ({ title }) => title,
      cell: (row) => <TechnologyName of={row} saidBy={row.entries} onOpen={onOpen} />,
    },
    { id: "first", title: "First", numeric: true, lowestFirst: true, place: "top", sortValue: ({ first }) => first, cell: ({ first }) => (onPhone ? `Turn ${first}` : first) },
    ...empires.map(
      ([index, name]): Column<TechnologyRow> => ({
        id: `empire-${index}`,
        title: inWords(name),
        numeric: true,
        lowestFirst: true,
        wraps: 72,
        sortValue: (row) => turnsOf(row, index)[0],
        cell: (row) => <Turns turns={turnsOf(row, index)} asked={asked} />,
      }),
    ),
  ];
  const onlyOnPhone: Column<TechnologyRow> = {
    id: "who",
    title: "Researched by",
    place: "text",
    // One without a name to press has no details that would say the rest.
    cell: (row) => (row.technology ? youAndFirst(row, empires, you) : row.entries.map(({ empire, turn }) => `${nameOf(empires, empire)}: turn ${turn}`)).map((words) => <div key={words}>{words}</div>),
  };
  const sorting = sortingFrom(sort) ?? { column: "first", down: false };
  const inOrderOf = (some: TechnologyRow[]) => sorted(some, columns, sorting);
  const others = inOrderOf(rows.filter(({ technology }) => !technology && isKnown));
  const today = inOrderOf(rows.filter((row) => !others.includes(row)));
  return (
    <DataTable
      label={tableOfAll}
      columns={onPhone ? [...columns, onlyOnPhone] : columns}
      rows={[...today, ...others]}
      groups={
        others.length > 0
          ? [
              ...(today.length > 0 ? [{ id: "today", heading: <GroupHeading title="In today's game" amount={today.length} />, rows: today }] : []),
              { id: "not-today", heading: <GroupHeading title={notToday} amount={others.length} />, rows: others },
            ]
          : undefined
      }
      rowKey={({ id }) => id}
      sorting={sorting}
      onSort={onSort}
      openKey={openKey && rows.find(({ entries }) => entries.some(({ technology }) => technology?.ref.key === openKey))?.id}
      opened={opened}
      empty={<NothingFound one="technology" question={question} />}
    />
  );
}

function nameOf(empires: [number, EmpireName][], empire: number): string {
  const name = empires.find(([index]) => index === empire)?.[1];
  return name ? inWords(name) : "";
}

const turnsOf = ({ entries }: TechnologyRow, empire: number) => entries.filter((entry) => entry.empire === empire).map(({ turn }) => turn);

/** "You: turn 8" and "First: Aspects, turn 5", or "You: turn 1, among the first". */
function youAndFirst(row: TechnologyRow, empires: [number, EmpireName][], you: number): string[] {
  const mine = turnsOf(row, you)[0];
  const [first, ...others] = new Set(row.entries.filter(({ turn }) => turn === row.first).map(({ empire }) => empire));
  if (mine === row.first) return [`You: turn ${mine}, ${others.length > 0 ? "among the first" : "first"}`];
  return [`You: ${mine ? `turn ${mine}` : "never"}`, `First: ${nameOf(empires, first)}${others.length > 0 ? ` and ${others.length} more` : ""}, turn ${row.first}`];
}

function Turns({ turns, asked }: { turns: number[]; asked: number[] }) {
  if (turns.length === 0) return <Never />;
  return turns.map((turn, index) => (
    <span key={index}>
      {index > 0 && ", "}
      {asked.includes(turn) ? <mark className={styles.asked}>{turn}</mark> : turn}
    </span>
  ));
}
