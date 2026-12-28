import type { ReactNode } from "react";
import { Icon } from "@/parts/Icon";
import styles from "./Signed.module.css";

/** What a hero or an item can do, one under the other, each with its picture at the left. */
export const SignedList = ({ children }: { children: ReactNode }) => <ul className={styles.list}>{children}</ul>;

interface SignedProps {
  /** Undefined where the game has no picture. The words stand under those of the others all the same. */
  icon: string | undefined;
  title: string;
  /** Behind the title: what kind of thing it is. */
  note?: ReactNode;
  children: ReactNode;
}

export const Signed = ({ icon, title, note, children }: SignedProps) => (
  <li>
    {icon && <Icon src={icon} className={styles.sign} />}
    <div>
      <h3>{title}</h3> {note && <small>{note}</small>}
      {children}
    </div>
  </li>
);
