import { useAddress } from "@/app/useAddress";
import { NotKnown } from "@/game/NotKnown";
import { numberInWords } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { sorted, sortingFrom } from "@/parts/sorted";
import { phone, useMedia } from "@/parts/useMedia";
import { atTheEnd, beginOfEra, inWords, withoutCitySince, type EmpireName } from "./empires";
import { EmpireLabel } from "./EmpireLabel";
import { Eras } from "./Eras";
import { HowItEnded } from "./HowItEnded";
import type { Empire, Measure, Report } from "./readReport";
import styles from "./ReportPage.module.css";

export interface NamedEmpire extends Empire {
  name: EmpireName;
  /** Where its turns stop before the game does. */
  endsOn?: number;
}

/** How every empire stood at the end, when it came how far, and how the game ended. */
export function Overview({ report, names }: { report: Report; names: Map<number, EmpireName> }) {
  const { params, adjust } = useAddress();
  const onPhone = useMedia(phone);
  const empires = report.empires.map((empire): NamedEmpire => {
    const last = empire.turns.at(-1)!.turn;
    return { ...empire, name: names.get(empire.index)!, endsOn: last < (report.lastTurn ?? 0) ? last : undefined };
  });
  const byScore = sorted(empires, columns, { column: "score", down: true });
  const sorting = sortingFrom(params.get("sort"));
  const shown = onPhone ? [...columns.filter(({ id, place }) => id === "empire" || place), others] : columns;
  return (
    <>
      <div className={styles.table}>
        <DataTable
          label="The empires at the end"
          columns={shown.map((column) => (column.id === "score" ? withTopScore(column, report.topScore) : column))}
          rows={sorted(byScore, columns, sorting)}
          rowKey={({ index }) => `${index}`}
          sorting={sorting ?? { column: "score", down: true }}
          onSort={(sort) => adjust({ sort: sort === "-score" ? null : sort })}
          empty=""
        />
      </div>
      <div className={styles.blocks}>
        <Eras empires={byScore} />
        <HowItEnded report={report} />
      </div>
    </>
  );
}

const amount = (id: Measure, title: string): Column<NamedEmpire> => ({
  id,
  title,
  numeric: true,
  sortValue: (empire) => atTheEnd(empire, id),
  cell: (empire) => {
    const value = atTheEnd(empire, id);
    return value === null ? <NotKnown /> : withNotes(numberInWords(Math.round(value)), onTurn(empire));
  },
});

/** A number, and under it what there is to say about it. */
const withNotes = (number: string, ...notes: (string | false | undefined)[]) => (
  <span className={styles.number}>
    {number} {notes.map((note) => note && <small key={note}>{note}</small>)}
  </span>
);

/** Whatever is said of the end, for this one it is not the end of the game. */
const onTurn = ({ endsOn }: NamedEmpire) => endsOn !== undefined && `on\u00a0turn\u00a0${endsOn}`;

const columns: Column<NamedEmpire>[] = [
  { id: "empire", title: "Empire", sortValue: ({ name }) => inWords(name), cell: ({ name }) => <EmpireLabel empire={name} /> },
  { ...amount("score", "Score"), place: "value" },
  {
    id: "era",
    title: "Era",
    numeric: true,
    place: "value",
    // Of two in the same Era, the one that was there first.
    sortValue: ({ lastEra, ...empire }) => lastEra && lastEra * 100_000 - (beginOfEra({ lastEra, ...empire }, lastEra) ?? 99_999),
    cell: (empire) => {
      if (empire.lastEra === null) return <NotKnown />;
      const turn = beginOfEra(empire, empire.lastEra);
      return withNotes(`${empire.lastEra}`, turn !== null && `since turn ${turn}`);
    },
  },
  amount("technologies", "Technologies"),
  {
    ...amount("cities", "Cities"),
    place: "value",
    cell: (empire) => {
      const cities = atTheEnd(empire, "cities");
      const since = withoutCitySince(empire);
      return cities === null ? <NotKnown /> : withNotes(numberInWords(cities), since !== undefined && `none since turn ${since}`, onTurn(empire));
    },
  },
  amount("territories", "Territories"),
  amount("populations", "Population"),
  amount("units", "Units"),
];

/** The rest of the numbers, for a phone. */
const others: Column<NamedEmpire> = {
  id: "others",
  title: "More",
  place: "text",
  cell: (empire) =>
    columns
      .filter(({ id, place }) => id !== "empire" && !place)
      .map(({ id, title }) => {
        const value = atTheEnd(empire, id as Measure);
        // A space that does not break: the number stays with its word.
        return `${title}\u00a0${value === null ? "not known" : numberInWords(Math.round(value))}`;
      })
      .concat(onTurn(empire) || [])
      // Nor does a line begin with the dot.
      .join("\u00a0· "),
};

const withTopScore = (column: Column<NamedEmpire>, topScore: number | null): Column<NamedEmpire> => ({
  ...column,
  cell: (empire) => {
    const score = atTheEnd(empire, "score");
    return score === null ? <NotKnown /> : withNotes(numberInWords(Math.round(score)), empire.index === topScore && "Top score", onTurn(empire));
  },
});
