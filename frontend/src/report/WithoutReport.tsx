import { Link } from "react-router-dom";
import { Choosing, StaysHere } from "./Choosing";
import type { FileReading } from "./useReading";
import styles from "./ReportPage.module.css";

/** What the page is for, how to open a report, and how to get one. */
export function WithoutReport({ reading }: { reading: FileReading }) {
  return (
    <div className={styles.without}>
      <p className={styles.lead}>
        See how your last game went: who led on which turn, what every empire researched, and every City at the end.
      </p>
      <Choosing reading={reading} />
      <StaysHere />
      <h2>How to get one</h2>
      <ol>
        <li>
          Install the mod <Link to="/mods">End Game Report</Link>.
        </li>
        <li>Finish a game. At the victory screen the mod writes the file.</li>
        <li>
          It is in the folder of the game, under <code>BepInEx\reports</code>.
          <details>
            <summary>The whole path</summary>
            <code>C:\Program Files (x86)\Steam\steamapps\common\ENDLESS Legend 2\BepInEx\reports</code>
          </details>
        </li>
      </ol>
    </div>
  );
}
