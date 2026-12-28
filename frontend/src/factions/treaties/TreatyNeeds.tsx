import type { Treaty, TreatyCondition } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { textInWords } from "@/game/words";
import { conditionLines, neverInWords, whoInWords } from "./words";
import styles from "./TreatyNeeds.module.css";

interface TreatyNeedsProps {
  treaty: Treaty;
  /** The conditions because of which the faction of the reader can never propose it. */
  closed: TreatyCondition[];
  /** Others can declare it to the faction of the reader all the same. */
  isForOthers: boolean;
}

/** What must hold before one can have a treaty, line by line. */
export function TreatyNeeds({ treaty, closed, isForOthers }: TreatyNeedsProps) {
  const { conditions, eitherWay } = treaty;
  const isSaid = (condition: TreatyCondition) =>
    closed.includes(condition) || closed.some(({ factions }) => factions.length > 0 && keys(factions) === keys(condition.factions));
  const left = conditions.filter((condition) => !isSaid(condition));
  return (
    <div className={styles.needs}>
      {closed.length > 0 && (
        <p className={styles.never}>
          <GameText text={neverInWords(treaty, closed[0])} />
        </p>
      )}
      {isForOthers && <p>Others can declare it to you</p>}
      {whoInWords({ eitherWay, conditions: left }).map(({ words, shutsOut }) => (
        <p key={words} className={shutsOut ? styles.shutsOut : undefined}>
          {words}
        </p>
      ))}
      {conditionLines(treaty, left).map((text) => (
        <p key={textInWords(text)}>
          <GameText text={text} />
        </p>
      ))}
      {conditions.length === 0 && <p className="muted">Nothing</p>}
    </div>
  );
}

const keys = (factions: { key: string }[]) => factions.map(({ key }) => key).join();
