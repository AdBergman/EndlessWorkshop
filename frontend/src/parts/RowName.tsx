import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { RowButton } from "./RowButton";
import styles from "./RowName.module.css";

interface RowNameProps {
  name: string;
  /** Its picture in the game, in one colour. Undefined where the game has none. */
  icon?: { src: string; color?: string };
  /** Under the name: who else can have it. */
  note?: ReactNode;
  onOpen: () => void;
}

/** The first cell of a row that is several lines high: the icon, the name that opens the details, and a note. */
export const RowName = ({ name, icon, note, onOpen }: RowNameProps) => (
  <div className={styles.its}>
    {icon && <Icon {...icon} className={styles.icon} />}
    <div className={styles.name}>
      <RowButton onClick={onOpen}>{name}</RowButton>
      {note && <small>{note}</small>}
    </div>
  </div>
);
