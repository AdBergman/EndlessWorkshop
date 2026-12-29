import type { Adjacency, Building } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { amountAsText } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import type { YieldKind } from "@/game/types";
import { Hint } from "@/parts/Hint";
import { neighboursOf, type Player } from "./forPlayer";
import styles from "./lines.module.css";
import { besideInWords, oneOf, onlyFirstInWords } from "./words";

interface FromNeighbourProps {
  /** The District that gets it. */
  building: Building;
  line: Adjacency;
  player: Player;
  helps?: YieldKind;
  /** Makes a District's name open it. */
  onOpen?: (district: Named) => void;
  /** "Each" or "Beside a" stands before it already, for several lines at once. */
  isUnderLabel?: true;
}

/** "Each Resource Deposit +6 Dust", "Beside a Works +4 Dust". */
export function FromNeighbour({ building, line, player, helps, onOpen, isUnderLabel }: FromNeighbourProps) {
  const { text, of, amount, each } = line;
  if (!of || amount === undefined) return <GameText text={text} />;
  const neighbours = neighboursOf(building, line, player);
  const names = neighbours.map(({ name }) => name);
  const link = (district: Named) => (
    <button key={district.key} className="link" onClick={() => onOpen?.(district)}>
      {district.name}
    </button>
  );
  const words = (
    <span className={amount > 0 && of === helps ? styles.helps : undefined}>
      {!isUnderLabel && `${besideInWords(line, names)} `}
      {oneOf.formatToParts(names).map(({ value }, index) => {
        // Between two names stands a comma or an "or".
        const district = index % 2 === 0 ? neighbours[index / 2].district : undefined;
        return onOpen && district ? link({ ...district, name: value }) : value;
      })}{" "}
      <span className={styles.amount}>
        <GameText text={amountAsText(of, amount)} />
      </span>
    </span>
  );
  return each || onOpen ? words : <Hint content={onlyFirstInWords(oneOf.format(names))}>{words}</Hint>;
}
