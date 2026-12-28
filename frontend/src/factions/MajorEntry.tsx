import { titleId } from "@/app/place";
import { openPopup } from "@/app/usePopup";
import type { MajorFactionAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { BigDot } from "./BigDot";
import { FactionEntry } from "./FactionEntry";
import { linksOf } from "./linksOf";
import { partsOf } from "./partsOf";
import { waysFrom } from "./views";
import styles from "./FactionEntry.module.css";

interface MajorEntryProps {
  line: MajorFactionLine;
  /** All that a player can choose. */
  factions: MajorFactionLine[];
  path: string;
}

/** The page of a faction that a player can choose. */
export function MajorEntry({ line, factions, path }: MajorEntryProps) {
  const { ref, difficulty, archetype, variantOf, summary } = line;
  return (
    <FactionEntry<MajorFactionAnswer>
      line={line}
      path={path}
      navigation={{ ways: waysFrom.major, groups: [{ factions: factions.map(({ ref }) => ref) }] }}
      head={(faction) => (
        <>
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
              <p className={styles.quote}>{faction && `“${faction.quote}”`}</p>
            </div>
            <Play faction={ref} />
          </header>
          <p className={styles.summary}>
            <GameText text={summary} />
          </p>
        </>
      )}
      partsOf={(faction) => partsOf(faction, factions.length - 1)}
      linksOf={linksOf}
    />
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
