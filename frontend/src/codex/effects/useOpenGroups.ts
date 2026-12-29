import { useReducer } from "react";
import type { EffectGroup } from "@/game/codexTypes";
import { keepForReload, keptBefore } from "@/parts/forReload";
import type { EffectFilters } from "./effectList";

/** What a reader has opened and closed. It is here until the window is closed, so that the way back leads to the same place. */
const chosen = new Map(keptBefore<[string, boolean][]>("effect groups"));
keepForReload("effect groups", () => [...chosen]);

/** Only the first group is open, or the page would be 40 screens long. What was searched or filtered shows all that it has. */
export function useOpenGroups({ question, group: only, does, who, isNegative }: EffectFilters, first: EffectGroup | undefined) {
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  // One letter still finds nearly everything.
  const isNarrow = question.length > 1 || !!only || !!does || !!who || isNegative;
  const nameOf = (group: EffectGroup) => [group, ...(isNarrow ? [question, only, does, who, isNegative] : [])].join("|");
  const isOpen = (group: EffectGroup) => chosen.get(nameOf(group)) ?? (isNarrow || group === first);
  const toggle = (group: EffectGroup) => {
    chosen.set(nameOf(group), !isOpen(group));
    redraw();
  };
  return { isOpen, toggle };
}
