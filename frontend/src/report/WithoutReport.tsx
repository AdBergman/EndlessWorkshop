import { Link } from "react-router-dom";
import { Explained, Part } from "@/parts/HowItWorks";
import { Choosing } from "./Choosing";
import type { FileReading } from "./useReading";
import styles from "./ReportPage.module.css";

/** What the page is for, and how to open a report. How to get one is for who has none. */
export function WithoutReport({ reading }: { reading: FileReading }) {
  return (
    <div className={styles.without}>
      <h1>Game report</h1>
      <p className={styles.lead}>See how your last game went: who led on which turn, what every empire researched, and every City at the end.</p>
      <Choosing reading={reading} />
      <p className={styles.stays}>The file stays on your computer. Your browser reads it; it is not sent to us or to anybody else.</p>
      <Explained id="get-one" title="How to get a file">
        <Part title="1. Install the mod">
          <p>
            It is called <Link to="/mods">End Game Report</Link>.
          </p>
        </Part>
        <Part title="2. Finish a game">
          <p>At the victory screen the mod writes the file.</p>
        </Part>
        <Part title="3. Find the file">
          <p>
            It is in the folder of the game, under <code>BepInEx\reports</code>. The whole path is{" "}
            <code>C:\Program Files (x86)\Steam\steamapps\common\ENDLESS Legend 2\BepInEx\reports</code>
          </p>
        </Part>
      </Explained>
    </div>
  );
}
