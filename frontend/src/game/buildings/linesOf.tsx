import type { ReactNode } from "react";
import type { Building, District } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { helpOf, yieldsIn } from "@/game/helpsWith";
import type { Text, YieldKind } from "@/game/types";
import { isOfUse, isOfUseToo, type Player } from "./forPlayer";
import { FromNeighbour } from "./FromNeighbour";
import styles from "./lines.module.css";
import { UnitsOnce } from "./UnitsOnce";

export interface RowLine {
  content: ReactNode;
  /** The lower, the earlier it stands in its row. */
  rank: number;
}

/** What helps stands first, then what has a number. */
const ranks = { gives: 0, saves: 1, number: 2, words: 3 };

export function rowLine(text: Text, helps?: YieldKind): RowLine {
  const content = <GameText text={text} />;
  const help = helpOf(text);
  if (helps && help.gives.includes(helps)) return { content: <strong className={styles.helps}>{content}</strong>, rank: ranks.gives };
  if (helps && help.saves.includes(helps)) return { content, rank: ranks.saves };
  return { content, rank: text.some((piece) => /\d/.test(piece.text ?? "")) ? ranks.number : ranks.words };
}

/** What a building gives to whom the page is for: its lines, and the units that come with it. */
export function linesOf(
  { effects, givesUnits }: Pick<Building, "effects" | "givesUnits">,
  player: Player,
  helps?: YieldKind,
): RowLine[] {
  return [
    ...effects
      .filter((line) => isOfUse(player, line.districts, yieldsIn(line.text)))
      .map((line) => rowLine(line.text, helps)),
    ...givesUnits.map(({ unit, amount }) => ({ content: <UnitsOnce unit={unit} amount={amount} />, rank: ranks.number })),
  ];
}

/** What a District gets from what stands beside it. */
export function neighbourLinesOf({ building, adjacency }: District, player: Player, helps?: YieldKind): RowLine[] {
  return adjacency
    .filter((line) => isOfUseToo(line, player))
    .map((line) => ({
      content: <FromNeighbour building={building} line={line} player={player} helps={helps} />,
      rank: helps && line.of === helps && (line.amount ?? 0) > 0 ? ranks.gives : ranks.number,
    }));
}
