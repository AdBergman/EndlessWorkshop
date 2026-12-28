import type { Adjacency } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { amountAsText } from "@/game/helpsWith";

/** What a neighbour changes: "+4 Dust", "−3 Food". */
export const Change = ({ line: { text, of, amount } }: { line: Pick<Adjacency, "text" | "of" | "amount"> }) => (
  <GameText text={of && amount !== undefined ? amountAsText(of, amount) : text} />
);
