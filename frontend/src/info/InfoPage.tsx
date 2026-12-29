import { useExtra } from "@/game/load";
import type { InfoAnswer } from "@/game/types";
import styles from "./InfoPage.module.css";

/** What the site is, whose the game is, where to find people, and of which version of the game the numbers are. No other page says any of it. */
export default function InfoPage() {
  const info = useExtra<InfoAnswer>("/info");
  return (
    <main className="page">
      <div className={styles.words}>
        <h1>Endless Workshop</h1>
        <p>
          Endless Workshop is an independent fan-made reference and planning tool for <strong>Endless Legend 2</strong>.
        </p>
        <p>
          It currently includes tools for factions, units, heroes, technologies, cities, quests, codex data, mods, and end-game report analysis.
        </p>
        <hr />
        <p className={styles.rights}>Endless Legend 2 is the copyrighted property of Amplitude Games.</p>
        <p className={styles.rights}>Endless Workshop is an independent fan project and is not affiliated with Amplitude Games.</p>
        <p className={styles.official}>Official resources:</p>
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
        <p>
          You can usually reach me on the official Discord as <strong>CalmBreakfast</strong>.
        </p>
        <p className={styles.version}>{info && `Data of game version ${info.gameVersion}`}</p>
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
