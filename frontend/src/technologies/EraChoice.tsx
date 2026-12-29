import { useAddress } from "@/app/useAddress";
import { placeOfEra } from "@/game/eras";
import { Choice } from "@/parts/Toolbar";
import { arriveAt } from "./eraPlace";
import styles from "./Research.module.css";

/** The way to an Era where a line of links has no room. It filters nothing, so it says the same again afterwards. */
export function EraChoice({ eras }: { eras: number[] }) {
  const { go, place: placeOfAddress } = useAddress();
  const goTo = (place: string) => {
    go({}, undefined, `#${place}`);
    arriveAt(place, placeOfAddress);
  };
  return (
    <div className={styles.choice}>
      <Choice label="Go to Era" all="Go to Era" options={eras.map((era) => ({ value: placeOfEra(era), name: `Era ${era}` }))} value="" onChange={goTo} />
    </div>
  );
}
