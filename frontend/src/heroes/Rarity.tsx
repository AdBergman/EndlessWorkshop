import type { Item } from "@/game/equipmentTypes";
import { rarityOf } from "./itemWords";
import styles from "./Rarity.module.css";

/** The word, with a colour close to the one in the game. */
export function Rarity({ item }: { item: Pick<Item, "rarity"> }) {
  return (
    <>
      <i className={`${styles.dot} ${styles[item.rarity]}`} />
      {rarityOf(item)}
    </>
  );
}
