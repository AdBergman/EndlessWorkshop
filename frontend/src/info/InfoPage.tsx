import { TitleLine } from "@/parts/TitleLine";
import styles from "./InfoPage.module.css";

/** What the site is, whose the game is, and where to find people. */
export default function InfoPage() {
  return (
    <main className="page">
      <TitleLine title="Info" />
      <div className={styles.words}>
        <p className={styles.lead}>
          Endless Workshop is an independent fan-made reference and planning tool for <strong>Endless Legend 2</strong>.
        </p>
        <p>
          It currently includes tools for factions, units, heroes, technologies, cities, quests, codex data, mods, and end-game report analysis.
        </p>
        <div className={styles.official}>
          <p>Official resources:</p>
          <ul>
            <li>
              <Outside address="https://discord.com/invite/amplitude">Discord</Outside>
            </li>
            <li>
              <Outside address="https://community.amplitude-studios.com/amplitude-studios/endless-legend-2/forums">Forums</Outside>
            </li>
            <li>
              <Outside address="https://wiki.hoodedhorse.com/ENDLESS_Legend_2/Main_Page">Wiki</Outside>
            </li>
          </ul>
        </div>
        <p>
          You can usually reach me on the official Discord as <strong>CalmBreakfast</strong>.
        </p>
        <p className={styles.rights}>
          Endless Legend 2 is the copyrighted property of Amplitude Games. Endless Workshop is an independent fan project and is not affiliated with
          Amplitude Games.
        </p>
      </div>
    </main>
  );
}

function Outside({ address, children }: { address: string; children: string }) {
  return (
    <a href={address} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
