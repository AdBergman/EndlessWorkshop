import { Emblem } from "@/game/Emblem";
import { NotKnown } from "@/game/NotKnown";
import type { Column } from "@/parts/DataTable";
import { RowButton } from "@/parts/RowButton";
import { isWithoutCity, roundInWords, titles } from "./chartLines";
import { beginOfEra, eraOn, inWords, withoutCitySince, type EmpireName } from "./empires";
import type { Empire, Measure, Turn } from "./readReport";
import styles from "./ReportPage.module.css";

/** An empire as it was on the turn that the reader looks at. */
export interface EmpireRow extends Empire {
  /** The number that it has in this report. It is nothing of the game. */
  ref: { key: string; name: string };
  name: EmpireName;
  /** Its numbers on that turn, or the last ones before it. */
  now?: Turn;
}

export const valueOf = ({ now }: EmpireRow, measure: Measure) => (!now || isWithoutCity(now, measure) ? null : now[measure]);

export function valueInCell(empire: EmpireRow, measure: Measure) {
  const value = valueOf(empire, measure);
  if (value !== null) return roundInWords(value);
  return isWithoutCity(empire.now, measure) ? <span className="muted">no City</span> : <NotKnown />;
}

const amount = (id: Measure, more?: Partial<Column<EmpireRow>>): Column<EmpireRow> => ({
  id,
  title: titles[id],
  numeric: true,
  sortValue: (empire) => valueOf(empire, id),
  cell: (empire) => valueInCell(empire, id),
  ...more,
});

/** What a phone has in the opened row. */
export const notOnPhone: Measure[] = ["territories", "populations", "units", "approval"];

export const empireColumns = (turn: number, onOpen: (key: string) => void): Column<EmpireRow>[] => [
  {
    id: "empire",
    title: "Empire",
    beside: <span className={styles.onTurn}> on turn {turn}</span>,
    wraps: 215,
    sortValue: ({ name }) => inWords(name),
    cell: ({ ref, name, now, ...empire }) => {
      const gone = withoutCitySince(empire);
      return (
        <span className={styles.empireRow}>
          <Emblem faction={name.faction} />
          <span>
            <RowButton onClick={() => onOpen(ref.key)}>{name.name}</RowButton> {name.isYou && "(you) "}
            {gone !== undefined && gone <= turn && <small>no City since turn {gone}</small>}
            {now && now.turn < turn && <small>numbers of turn {now.turn}</small>}
          </span>
        </span>
      );
    },
  },
  amount("score", { place: "value", share: 1.4 }),
  {
    id: "era",
    title: "Era",
    numeric: true,
    place: "value",
    // Of two in the same Era, the one that was there first.
    sortValue: (empire) => {
      const era = eraOn(empire, turn);
      return era && era * 100_000 - (beginOfEra(empire, era) ?? 99_999);
    },
    cell: (empire) => eraOn(empire, turn) ?? <NotKnown />,
  },
  amount("cities", { place: "value" }),
  amount("territories"),
  amount("populations"),
  amount("units"),
  amount("technologies", { short: "Tech", place: "value", share: 1.4 }),
  amount("food", { leavesBelow: 1000 }),
  amount("industry", { leavesBelow: 1000 }),
  amount("dust", { leavesBelow: 1000 }),
  amount("science", { leavesBelow: 1000 }),
  amount("influence", { leavesBelow: 1000 }),
  amount("approval"),
];
