import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { Icon, type IconProps } from "./Icon";
import { RowButton } from "./RowButton";
import styles from "./RowName.module.css";

interface RowNameProps {
  name: string;
  /** Its picture in the game. Undefined where the game has none. */
  icon?: IconProps;
  /** No row of the table has one, so none keeps a place for it. */
  isPlain?: boolean;
  /** Under the name, such as who else can have it. Several stand under each other. */
  note?: ReactNode | ReactNode[];
  onOpen?: () => void;
  /** In place of details under the row: it opens somewhere else. */
  link?: Pick<LinkProps, "to" | "state">;
}

/** The first cell of a row that is several lines high: the icon, the name that opens the details, and a note. data-hangs: DataTable.module.css. */
export const RowName = ({ name, icon, isPlain, note, onOpen, link }: RowNameProps) => (
  <div className={isPlain ? undefined : styles.its} data-hangs={!isPlain || undefined}>
    {icon && <Icon {...icon} className={styles.icon} />}
    <div className={isPlain ? styles.plain : styles.name}>
      {link ? (
        <Link data-opens {...link}>
          {name}
        </Link>
      ) : (
        <RowButton onClick={onOpen}>{name}</RowButton>
      )}
      {[note].flat().map((one, index) => one && <small key={index}>{one}</small>)}
    </div>
  </div>
);
