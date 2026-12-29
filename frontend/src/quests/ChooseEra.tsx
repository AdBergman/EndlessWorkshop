import { erasToChoose, readEra } from "@/game/eras";
import { useMyGame } from "@/game/myGame";
import styles from "./ChooseEra.module.css";

/** From "+200 to 3,700, by Era" to the one amount, where somebody reads it. It is the Era of My faction, so all pages go along. */
export function ChooseEra() {
  const [{ era }, keep] = useMyGame();
  return (
    <label className={styles.rewards}>
      Rewards for{" "}
      <select value={era ?? ""} onChange={({ target }) => keep((before) => ({ ...before, era: readEra(target.value) }))}>
        <option value="">every Era</option>
        {Array.from({ length: erasToChoose }, (_, index) => index + 1).map((one) => (
          <option key={one} value={one}>
            Era {one}
          </option>
        ))}
      </select>
    </label>
  );
}
