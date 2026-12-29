import type { ReactNode } from "react";
import type { Building, District } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { helpOf, yieldsIn } from "@/game/helpsWith";
import type { EffectLine, YieldKind } from "@/game/types";
import { UnitsOnce } from "@/game/UnitsOnce";
import { isOfUse, isOfUseToo, isTakenAway, neighboursOf, type Player } from "./forPlayer";
import { FromNeighbour } from "./FromNeighbour";
import { Helping } from "./Helping";
import { besideInWords } from "./words";

export interface RowLine {
  content: ReactNode;
  /** The lower, the earlier it stands in its row. */
  rank: number;
  /** From a neighbor: "Each" or "Beside a", and the rest of the line. Said once, the first word is enough for several lines. */
  beside?: { label: string; content: ReactNode };
}

/** What helps stands first, then what has a number. */
export const ranks = { gives: 0, saves: 1, number: 2, words: 3 };

export function rowLine(line: EffectLine, helps?: YieldKind): RowLine {
  const { text } = line;
  const content = <GameText text={text} />;
  const help = helpOf(line, helps);
  if (help === "gives") return { content: <Helping>{content}</Helping>, rank: ranks.gives };
  if (help === "saves") return { content, rank: ranks.saves };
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
      .filter((line) => isOfUse(player, line.districts, yieldsIn(line)) && !isTakenAway(line, player.faction))
      .map((line) => rowLine(line, helps)),
    ...givesUnits.map(({ unit, amount }) => ({ content: <UnitsOnce unit={unit} amount={amount} />, rank: ranks.number })),
  ];
}

/** What a District gets from what stands beside it. */
export function neighbourLinesOf({ building, adjacency }: District, player: Player, helps?: YieldKind): RowLine[] {
  return adjacency
    .filter((line) => isOfUseToo(line, player))
    .map((line) => {
      const its = { building, line, player, helps };
      return {
        content: <FromNeighbour {...its} />,
        rank: helps && line.of === helps && (line.amount ?? 0) > 0 ? ranks.gives : ranks.number,
        beside:
          line.of && line.amount !== undefined
            ? { label: besideInWords(line, neighboursOf(building, line, player).map(({ name }) => name)), content: <FromNeighbour {...its} isUnderLabel /> }
            : undefined,
      };
    });
}
