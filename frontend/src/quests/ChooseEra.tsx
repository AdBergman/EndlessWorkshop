import { erasToChoose, readEra } from "@/game/eras";
import { useRewardsEra } from "./rewardsEra";
import styles from "./ChooseEra.module.css";

/** From "+200 to 3,700, by Era" to the one amount, where somebody reads it. Only the pages of the quests go along. */
export function ChooseEra() {
  const [era, choose] = useRewardsEra();
  return (
    <label className={styles.rewards}>
      Rewards for{" "}
      <select value={era ?? ""} onChange={({ target }) => choose(readEra(target.value))}>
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
