import type { Adjacency } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { amountAsText } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import type { YieldKind } from "@/game/types";
import { Hint } from "@/parts/Hint";
import type { Player } from "./cityList";
import { neighboursInWords, secondInWords } from "./districtRules";
import styles from "./FromNeighbour.module.css";

interface FromNeighbourProps {
  line: Adjacency;
  player: Player;
  helps?: YieldKind;
  /** Makes a District's name open it. */
  onOpen?: (district: Named) => void;
}

/** "Each Resource Deposit +6 Dust", "Beside a Works +4 Dust". */
export function FromNeighbour({ line, player, helps, onOpen }: FromNeighbourProps) {
  const { text, of, amount, each, beside } = line;
  if (!of || amount === undefined) return <GameText text={text} />;
  const names = neighboursInWords(line, player);
  // Several can have one name, and a faction has one of them.
  const named = beside.flatMap(({ districts }) => districts);
  const district = named.find(player.canHave) ?? named[0];
  const words = (
    <span className={amount < 0 ? styles.loss : of === helps ? styles.helps : undefined}>
      {each ? "Each" : /^[aeiou]/i.test(names) ? "Beside an" : "Beside a"}{" "}
      {onOpen && district ? <button className={styles.link} onClick={() => onOpen(district)}>{names}</button> : names}{" "}
      <GameText text={amountAsText(of, amount)} />
    </span>
  );
  return each || onOpen ? words : <Hint content={secondInWords(line, names)}>{words}</Hint>;
}
