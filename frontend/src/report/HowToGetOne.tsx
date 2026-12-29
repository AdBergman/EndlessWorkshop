import { Link } from "react-router-dom";
import { Part } from "@/parts/HowItWorks";
import styles from "./ReportPage.module.css";

export const howToGetOne = "How to get a file";

export const HowToGetOne = () => (
  <>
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
        It is in the folder of the game, under <code className={styles.path}>BepInEx\reports</code>. The whole path is{" "}
        <code className={styles.path}>C:\Program Files (x86)\Steam\steamapps\common\ENDLESS Legend 2\BepInEx\reports</code>
      </p>
    </Part>
  </>
);

export const itStays = "The file stays on your computer. Your browser reads it; it is not sent to us or to anybody else.";
