import { usePartInView } from "@/app/place";
import type { Ref } from "@/game/types";

/** The place of a quest in a book. */
export const partId = ({ key }: Pick<Ref, "key">) => `read-${key}`;

/** Of these quests the one that is being read. Outside a book it is the first of them, if there is one. */
export function useQuestInView(quests: Ref[]): Ref {
  const inView = usePartInView(quests.map(partId));
  return quests.find((quest) => partId(quest) === inView) ?? quests[0];
}
