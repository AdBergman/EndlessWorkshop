import { createContext, use } from "react";
import type { AddressChanges } from "@/app/useAddress";
import { useKept } from "@/parts/useKept";
import { readEra } from "./eras";
import type { Ref } from "./types";

/** What a reader plays at the moment. */
export interface MyGame {
  /** With its name, so that the header can say it before anything is loaded. */
  faction?: Pick<Ref, "key" | "name">;
  era?: number;
}

type KeptGame = [MyGame, (game: MyGame) => void];

/** The one that App keeps. Without it nothing is chosen. */
export const MyGameContext = createContext<KeptGame>([{}, () => undefined]);

/** My game filters nothing by itself. It writes filters into links, so what a reader sees always stands in the address. */
export const useMyGame = () => use(MyGameContext);

export function useKeptGame(): KeptGame {
  const [kept, keep] = useKept<MyGame | null>("myGame", null);
  // It may be older than this page, or have been changed by hand.
  const { faction, era } = kept ?? {};
  return [{ faction: faction?.key && faction.name ? faction : undefined, era: readEra(`${era}`) }, keep];
}

/** My game as filters of a page: `?faction=…&era=…`. */
export const asFilters = ({ faction, era }: MyGame): AddressChanges => ({ faction: faction?.key, era: era?.toString() });
