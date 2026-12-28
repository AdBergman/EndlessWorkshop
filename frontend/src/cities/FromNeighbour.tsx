import type { Adjacency, Building } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { amountAsText } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import type { YieldKind } from "@/game/types";
import { Hint } from "@/parts/Hint";
import type { Player } from "./cityList";
import { neighboursOf, secondInWords } from "./districtRules";
import { oneOf } from "./words";
import styles from "./FromNeighbour.module.css";

interface FromNeighbourProps {
  /** The District that gets it. */
  building: Building;
  line: Adjacency;
  player: Player;
  helps?: YieldKind;
  /** Makes a District's name open it. */
  onOpen?: (district: Named) => void;
}

/** "Each Resource Deposit +6 Dust", "Beside a Works +4 Dust". */
export function FromNeighbour({ building, line, player, helps, onOpen }: FromNeighbourProps) {
  const { text, of, amount, each } = line;
  if (!of || amount === undefined) return <GameText text={text} />;
  const neighbours = neighboursOf(building, line, player);
  const names = neighbours.map(({ name }) => name);
  const link = (district: Named) => (
    <button key={district.key} className={styles.link} onClick={() => onOpen?.(district)}>
      {district.name}
    </button>
  );
  const words = (
    <span className={amount < 0 ? styles.loss : of === helps ? styles.helps : undefined}>
      {each ? "Each" : /^[aeiou]/i.test(names[0]) ? "Beside an" : "Beside a"}{" "}
      {oneOf.formatToParts(names).map(({ value }, index) => {
        // Between two names stands a comma or an "or".
        const district = index % 2 === 0 ? neighbours[index / 2].district : undefined;
        return onOpen && district ? link({ ...district, name: value }) : value;
      })}{" "}
      <GameText text={amountAsText(of, amount)} />
    </span>
  );
  return each || onOpen ? words : <Hint content={secondInWords(line, oneOf.format(names))}>{words}</Hint>;
}
