import { useAddress } from "@/app/useAddress";
import { asFilters, useMyGame } from "./myGame";

/** Puts the filters of a page back to My game. It is there only while they say something else. */
export function MyGameButton() {
  const { params, adjust } = useAddress();
  const [game] = useMyGame();
  const mine = Object.entries(asFilters(game)).filter(([, wanted]) => wanted);
  if (mine.every(([name, wanted]) => params.get(name) === wanted)) return null;
  return <button onClick={() => adjust(Object.fromEntries(mine))}>My game</button>;
}
