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

type KeptGame = [MyGame, (change: (before: MyGame) => MyGame) => void];

/** The one that App keeps. Without it nothing is chosen. */
export const MyGameContext = createContext<KeptGame>([{}, () => undefined]);

/** My game filters nothing by itself. It writes filters into links, so what a reader sees always stands in the address. */
export const useMyGame = () => use(MyGameContext);

export const useKeptGame = (): KeptGame => useKept("myGame", readGame);

function readGame(kept: unknown): MyGame {
  const { faction, era } = (kept ?? {}) as Partial<Record<keyof MyGame, unknown>>;
  const { key, name } = (faction ?? {}) as Partial<Record<keyof Ref, unknown>>;
  const isFaction = typeof key === "string" && typeof name === "string" && key !== "" && name !== "";
  return { faction: isFaction ? { key, name } : undefined, era: typeof era === "number" ? readEra(`${era}`) : undefined };
}

/** My game as filters of a page: `?faction=…&era=…`. */
export const asFilters = ({ faction, era }: MyGame): AddressChanges => ({ faction: faction?.key, era: era?.toString() });
