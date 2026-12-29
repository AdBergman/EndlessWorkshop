import { openPopup } from "@/app/usePopup";
import { useMyGame } from "@/game/myGame";

/** The way from "+200 to 3,700, by Era" to the one amount. Whoever has chosen an Era sees it at the top of every page. */
export function ChooseEra() {
  const [{ era }] = useMyGame();
  if (era) return null;
  return (
    <button className="link" onClick={() => openPopup("my-game")}>
      Choose your Era
    </button>
  );
}
