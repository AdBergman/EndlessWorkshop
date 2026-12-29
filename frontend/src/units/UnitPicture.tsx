import { unitClassIcon } from "@/game/icons";
import type { PathUnit } from "@/game/units/paths";
import { pictureOf } from "@/game/units/pictures";
import { Icon } from "@/parts/Icon";
import styles from "./UnitPicture.module.css";

/** A unit as the game shows it. One without a picture has the icon of its class. */
export function UnitPicture({ unit }: { unit: PathUnit }) {
  const picture = pictureOf(unit);
  return picture ? (
    // With its key, or the picture of the unit before would stay until this one has come.
    <img key={picture} src={picture} alt="" width={300} height={250} className={styles.picture} />
  ) : (
    <div className={`${styles.picture} ${styles.noPicture}`}>
      <Icon src={unitClassIcon(unit.unitClass.key) ?? ""} />
    </div>
  );
}
