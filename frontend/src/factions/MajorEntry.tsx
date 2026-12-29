import { titleId } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { openPopup } from "@/app/usePopup";
import { emblemOf } from "@/game/emblems";
import type { MajorFactionAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import { Icon } from "@/parts/Icon";
import { comparing } from "./compare/address";
import { OpenComparison } from "./compare/OpenComparison";
import { FactionEntry } from "./FactionEntry";
import { linksOf } from "./linksOf";
import { partsOf } from "./partsOf";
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
  const emblem = emblemOf(ref);
  return (
    <FactionEntry<MajorFactionAnswer>
      line={line}
      path={path}
      groups={[{ factions: factions.map(({ ref }) => ref) }]}
      head={
        <>
          <header className={styles.head}>
            {emblem && <Icon {...emblem} />}
            <div>
              <h1 id={titleId} tabIndex={-1}>
                {ref.name}
              </h1>
              <p>
                {archetype}, difficulty {difficulty}
                {variantOf && `, a version of the ${variantOf.name}`}
              </p>
            </div>
            <Compare faction={ref} />
            <Play faction={ref} />
          </header>
          <p className={styles.summary}>
            <GameText text={summary} />
          </p>
        </>
      }
      partsOf={(faction) => partsOf(faction, factions.length - 1)}
      amountsOf={({ traits }) => traits}
      linksOf={linksOf}
      over={<OpenComparison />}
    />
  );
}

/** Starts a comparison with it. The other one is chosen there. */
function Compare({ faction }: { faction: Ref }) {
  const { go } = useAddress();
  return <button onClick={() => go(comparing([faction]))}>Compare with another faction</button>;
}

/** Sets the faction of My game, and leaves the Era alone. A second press does not take it back, it shows where that is done. */
function Play({ faction: { key, name } }: { faction: Ref }) {
  const [{ faction }, keep] = useMyGame();
  if (faction?.key === key) return <button onClick={() => openPopup("my-game")}>Your faction</button>;
  return <button onClick={() => keep((before) => ({ ...before, faction: { key, name } }))}>I play the {name}</button>;
}
