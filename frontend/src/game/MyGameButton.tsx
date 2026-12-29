import { useLocation } from "react-router-dom";
import { sectionAt } from "@/app/sections";
import { useAddress } from "@/app/useAddress";
import { thenToCount } from "@/parts/thenToCount";
import { useMyGame } from "./myGame";

/** Puts the filters of a page back to My game. It is there only while they say something else. */
export function MyGameButton() {
  const { params, filterBy } = useAddress();
  const [game] = useMyGame();
  const section = sectionAt(useLocation());
  const mine = Object.entries(section?.startFilters?.(game) ?? {}).filter(([, wanted]) => wanted);
  if (mine.every(([name, wanted]) => params.get(name) === wanted)) return null;
  const goThere = () => filterBy(Object.fromEntries(mine), section?.startPlace?.(game));
  return <button onClick={() => thenToCount(goThere)}>My faction</button>;
}
