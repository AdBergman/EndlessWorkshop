import { createContext } from "react";
import type { Ref } from "@/game/types";

/** Whether a faction can get what is shown here. For whom something is of no use is said only about those. */
export const CanGet = createContext<(faction: Pick<Ref, "key">) => boolean>(() => true);

/** Null: everybody. */
export const isAmong = (factions: Ref[] | null) => (faction: Pick<Ref, "key">) => !factions || factions.some(({ key }) => key === faction.key);
