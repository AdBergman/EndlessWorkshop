import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { usePlaceOfAddress } from "@/app/place";
import { PlaceLink } from "@/app/PlaceLink";
import { TitleLine } from "@/parts/TitleLine";
import { Enlarged, Screenshots, type Screenshot } from "./Screenshots";
import styles from "./ModsPage.module.css";

const bepInEx = "https://github.com/BepInEx/BepInEx/releases";
const installation = "mods-installation";

/** A table of the mods, one row each, and how to install them. */
export default function ModsPage() {
  usePlaceOfAddress(true);
  const [enlarged, setEnlarged] = useState<Screenshot>();

  return (
    <main className="page">
      <TitleLine title="Mods">
        <p>Requires: BepInEx 5.x Windows x64</p>
        <p className={styles.links}>
          <Download from={bepInEx}>Get BepInEx</Download>
          <PlaceLink id={installation}>View install steps</PlaceLink>
        </p>
      </TitleLine>

      <section className={styles.group}>
        <header>
          <h2>Essentials Mod Pack</h2>
          <p>A small bundle of mods that smooth out rough edges without changing the game fundamentally.</p>
          <Download isMain from="https://github.com/AdBergman/EL2Mods/releases/tag/essentials-pack-v1.0.0">
            Download Essentials Pack v1.0.0
          </Download>
        </header>
        <Mod
          name="WorldGen"
          screenshots={[
            { src: "worldgen-1", width: 1568, height: 656, caption: "WorldGen map variety" },
            { src: "worldgen-2", width: 1568, height: 656, caption: "Larger, more varied worlds" },
            { src: "worldgen-3", width: 1568, height: 656, caption: "Terrain and water generation" },
            { src: "worldgen-4", width: 1568, height: 656, caption: "Late-game world shape" },
            { src: "worldgen-5", width: 1568, height: 656, caption: "World generation variation" },
            { src: "worldgen-6", width: 1568, height: 656, caption: "Persistent water after monsoon" },
          ]}
          onEnlarge={setEnlarged}
        >
          <p>More varied map generation, slightly larger worlds, and persistent water after the final monsoon.</p>
          <p>
            WorldGen adds more map variety, nudges map size upward a bit, and keeps water in play after the final monsoon so the late game remains
            closer to the world the match built toward.
          </p>
        </Mod>
        <Mod
          name="BulkTrade"
          screenshots={[{ src: "mod-bulktrade", width: 768, height: 384, caption: "Bulk trading shortcuts" }]}
          onEnlarge={setEnlarged}
        >
          <p>Adds bulk trading shortcuts: Shift + Click for 10x and Ctrl + Click for 50x.</p>
          <p>
            BulkTrade removes repetitive market clicking by adding higher-volume buy and sell shortcuts, making common trading flows much faster
            without changing the underlying economy.
          </p>
        </Mod>
        <Mod
          name="SyntheticHarmony"
          screenshots={[
            { src: "mod-syntheticharmony", width: 417, height: 442, caption: "Approval stability for AI factions", smallShows: "50% 20%" },
          ]}
          onEnlarge={setEnlarged}
        >
          <p>Helps AI factions stay competitive by stabilizing approval over time.</p>
          <p>
            SyntheticHarmony helps AI factions avoid approval collapse, which keeps them more functional and competitive deeper into the match without
            rewriting their broader behavior.
          </p>
        </Mod>
      </section>

      <section className={styles.group}>
        <header>
          <h2>Support Tools</h2>
        </header>
        <Mod
          name="Quest Recovery"
          download={<Download from="https://github.com/AdBergman/EL2Mods/releases/tag/v1.1.0">Download Quest Recovery</Download>}
          screenshots={[{ src: "mod-quest", width: 943, height: 273, caption: "Quest Recovery overlay", smallShows: "right" }]}
          onEnlarge={setEnlarged}
        >
          <p>Single-player recovery tool for stuck major faction quest steps.</p>
          <p>
            A targeted recovery utility for salvaging blocked campaign progress in single-player saves. It is meant as a support tool rather than part
            of the default Essentials experience.
          </p>
        </Mod>
        <Mod
          name="End Game Report"
          download={<Download from="https://github.com/AdBergman/EL2StatsMod/releases/tag/v1.1.0">Download End Game Report</Download>}
          screenshots={[{ src: "mod-summary", width: 1094, height: 748, caption: "Summary analysis from an exported report", smallShows: "top" }]}
          onEnlarge={setEnlarged}
        >
          <p>
            Writes a report at the victory screen, to be opened on the page <Link to="/summary">Summary</Link>.
          </p>
          <p>
            The report has the scores, technologies and Cities of every empire. Your browser reads the file; it is not sent to us. Best treated as a
            companion utility rather than a gameplay mod.
          </p>
        </Mod>
      </section>

      <section className={styles.group}>
        <header>
          <h2 id={installation} tabIndex={-1}>
            Installation
          </h2>
        </header>
        <div className={styles.steps}>
          <div className={styles.words}>
            <h3>1. Install BepInEx</h3>
            <p>Download BepInEx 5.x Windows x64, extract it into the Endless Legend 2 folder, then launch the game once.</p>
            <p>GitHub release pages have the full release notes for each download.</p>
            <Download from={bepInEx}>BepInEx releases</Download>
          </div>
          <div className={styles.words}>
            <h3>2. Install Mods</h3>
            <p>Extract the mod or modpack zip into the same folder as ENDLESS Legend 2.exe so files land under BepInEx/plugins.</p>
            <p>The Essentials Pack is the recommended starting point.</p>
          </div>
        </div>
      </section>

      {enlarged && <Enlarged {...enlarged} onClose={() => setEnlarged(undefined)} />}
    </main>
  );
}

interface ModProps {
  name: string;
  /** The first stands at the left of the row, the others under the words. */
  screenshots: Screenshot[];
  /** One that comes with a pack has none of its own. */
  download?: ReactNode;
  onEnlarge: (screenshot: Screenshot) => void;
  children: ReactNode;
}

function Mod({ name, screenshots, download, onEnlarge, children }: ModProps) {
  const [first, ...others] = screenshots;
  return (
    <article className={styles.mod}>
      <h3>{name}</h3>
      <div className={styles.first}>
        <Screenshots of={name} all={[first]} onEnlarge={onEnlarge} />
      </div>
      <div className={styles.words}>{children}</div>
      {download && <p className={styles.download}>{download}</p>}
      {others.length > 0 && (
        <div className={styles.others}>
          <Screenshots of={name} all={others} onEnlarge={onEnlarge} />
        </div>
      )}
    </article>
  );
}

function Download({ from, isMain, children }: { from: string; isMain?: true; children: ReactNode }) {
  return (
    <a href={from} target="_blank" rel="noreferrer" className={isMain && "main-action"}>
      {children}
    </a>
  );
}
