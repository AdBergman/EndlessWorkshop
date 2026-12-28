import { openPopup } from "@/app/usePopup";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { addressOf } from "@/app/addresses";
import { Loading } from "@/game/Answer";
import type { MajorFactionAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { BigDot } from "./BigDot";
import { FactionNav } from "./FactionNav";
import { PartOfPage } from "./Part";
import { partsOf } from "./partsOf";
import { titleId, usePlaceOfAddress } from "./place";
import { textInWords } from "./words";
import styles from "./FactionEntry.module.css";

interface FactionEntryProps {
  /** What the list of all factions says about it. It is there first. */
  line: MajorFactionLine;
  /** Where its own answer comes from. */
  path: string;
  factions: MajorFactionLine[];
}

/** Everything about one faction, on one page. */
export function FactionEntry({ line, path, factions }: FactionEntryProps) {
  const faction = useAnswer<MajorFactionAnswer>(path);
  const parts = faction ? partsOf(faction) : [];
  usePlaceOfAddress(!!faction);
  const { ref, difficulty, archetype, variantOf, summary } = line;
  return (
    <main className={`page ${styles.entry}`}>
      <PageSeo
        title={`${ref.name} | ${publicRouteSeo.factions.title}`}
        description={textInWords(summary).replaceAll("\n", " ")}
        path={addressOf(ref) ?? ""}
      />
      <FactionNav faction={ref} factions={factions} parts={parts.filter((part) => !part.isEmpty)} />
      <article>
        <header className={styles.head}>
          <BigDot faction={ref} />
          <div>
            <p className="kicker">
              {difficulty} · {archetype}
              {variantOf && ` · A version of the ${variantOf.name}`}
            </p>
            <h1 id={titleId} tabIndex={-1}>
              {ref.name}
            </h1>
            {faction && <p className={styles.quote}>“{faction.quote}”</p>}
          </div>
          <Play faction={ref} />
        </header>
        <p className={styles.summary}>
          <GameText text={summary} />
        </p>
        {faction ? parts.map((part) => <PartOfPage key={part.id} part={part} />) : <Loading of={ref.name} />}
      </article>
    </main>
  );
}

/** Sets the faction of My game, and leaves the Era alone. A second press does not take it back, it shows where that is done. */
function Play({ faction: { key, name } }: { faction: Ref }) {
  const [{ faction }, keep] = useMyGame();
  if (faction?.key === key) {
    return (
      <button className={`${styles.play} ${styles.mine}`} onClick={() => openPopup("my-game")}>
        ◆ Your faction
      </button>
    );
  }
  return (
    <button className={styles.play} onClick={() => keep((before) => ({ ...before, faction: { key, name } }))}>
      I play the {name}
    </button>
  );
}
