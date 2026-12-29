import { createContext, use, useEffect, useState } from "react";
import { useMyGame } from "@/game/myGame";
import { keepForReload, keptBefore } from "@/parts/forReload";

type RewardsEra = [number | undefined, (era: number | undefined) => void];

/** Which Era the rewards are for, on all pages of the quests and only there. QuestsPage holds it. */
export const RewardsEraContext = createContext<RewardsEra>([undefined, () => undefined]);

export const useRewardsEra = () => use(RewardsEraContext);

/** What was chosen, and the Era of My faction at that time. It outlives a look at another page, and is gone with the window. */
let last = keptBefore<{ era?: number; mine?: number }>("rewards era");
keepForReload("rewards era", () => last ?? null);

/** The Era of My faction, until another one is chosen for the rewards. A new one in the menu counts again. */
export function useKeptRewardsEra(): RewardsEra {
  const [{ era: mine }] = useMyGame();
  const [chosen, choose] = useState(last);
  const isOld = chosen && chosen.mine !== mine;
  if (isOld) choose(undefined);
  useEffect(() => {
    if (last?.mine !== mine) last = undefined;
  }, [mine]);
  return [
    chosen && !isOld ? chosen.era : mine,
    (era) => {
      last = { era, mine };
      choose(last);
    },
  ];
}
