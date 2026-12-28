import type { ReactNode } from "react";
import { Icon, type IconProps } from "./Icon";
import { RowButton } from "./RowButton";
import styles from "./RowName.module.css";

interface RowNameProps {
  name: string;
  /** Its picture in the game. Undefined where the game has none. */
  icon?: IconProps;
  /** Under the name, such as who else can have it. Several stand under each other. */
  note?: ReactNode | ReactNode[];
  onOpen: () => void;
}

/** The first cell of a row that is several lines high: the icon, the name that opens the details, and a note. */
export const RowName = ({ name, icon, note, onOpen }: RowNameProps) => (
  <div className={styles.its}>
    {icon && <Icon {...icon} className={styles.icon} />}
    <div className={styles.name}>
      <RowButton onClick={onOpen}>{name}</RowButton>
      {[note].flat().map((one, index) => one && <small key={index}>{one}</small>)}
    </div>
  </div>
);
