import { createContext, use } from "react";
import type { AddressChanges } from "@/app/useAddress";
import { useKept } from "@/parts/useKept";
import { readEra } from "./eras";
import { readNamed, type Named } from "./named";

/** What a reader plays at the moment. */
export interface MyGame {
  faction?: Named;
  era?: number;
}

type KeptGame = [MyGame, (change: (before: MyGame) => MyGame) => void];

/** The one that App keeps. Without it nothing is chosen. */
export const MyGameContext = createContext<KeptGame>([{}, () => undefined]);

/** My game filters nothing by itself. It writes filters into links, so what a reader sees always stands in the address. */
export const useMyGame = () => use(MyGameContext);

export const useKeptGame = (): KeptGame => useKept("myGame", readGame);

function readGame(kept: unknown): MyGame {
  const { faction, era } = (kept ?? {}) as Partial<Record<keyof MyGame, unknown>>;
  return {
    faction: readNamed(faction),
    era: typeof era === "number" ? readEra(`${era}`) : undefined,
  };
}

/** My game as filters of a page: `?faction=…&era=…`. */
export const asFilters = ({ faction, era }: MyGame): AddressChanges => ({ faction: faction?.key, era: era?.toString() });
