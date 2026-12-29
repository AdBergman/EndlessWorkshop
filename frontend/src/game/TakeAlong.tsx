import { CopyButton } from "@/parts/CopyButton";
import { toCsv, type CsvValue } from "@/parts/csv";
import { rowsOf } from "@/parts/rowsOf";
import { Switch } from "@/parts/Switch";
import { useShowsKeys } from "@/parts/useShowsKeys";
import { saveAs } from "./saveAs";
import styles from "./TakeAlong.module.css";

interface TakeAlongProps {
  /** Of the file, without its ending. */
  name: string;
  /** The label of the table. */
  table: string;
  /** With their titles. Without them the words are taken that stand in the table. */
  rows?: () => CsvValue[][];
  /** Its rows are nothing of the game, such as the empires of a match, so there are no keys to show or to take along. */
  withoutKeys?: true;
}

/** For who makes mods or a spreadsheet: the keys, and the table as it stands now. What the short words leave out is still heard. */
export function TakeAlong({ name, table, withoutKeys, ...props }: TakeAlongProps) {
  const [shows, toggle] = useShowsKeys();
  const { rows = () => (withoutKeys ? rowsOf(table).map(([, ...cells]) => cells) : rowsOf(table)) } = props;
  return (
    <div className={styles.take}>
      {!withoutKeys && (
        <Switch isOn={shows} onToggle={toggle}>
          Show keys
        </Switch>
      )}
      <CopyButton text={() => withTabs(rows())}>
        Copy <span className="heard">the table</span>
      </CopyButton>
      <button className="link" onClick={() => saveAs(name, toCsv(rows()))}>
        <span className="heard">Save as</span> CSV
      </button>
    </div>
  );
}

/** Cells with a tab between them, as every spreadsheet takes them. */
const withTabs = (rows: CsvValue[][]) => rows.map((row) => row.map((cell) => `${cell ?? ""}`.replace(/\s+/g, " ")).join("\t")).join("\n");
