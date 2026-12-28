import type { ReactNode } from "react";
import { Emblem } from "@/game/Emblem";
import type { Named } from "@/game/named";
import styles from "./ForMyFaction.module.css";

/** Over a table: what is so for the faction of the reader. */
export const ForMyFaction = ({ faction, children }: { faction: Named; children: ReactNode }) => (
  <p className={styles.mine}>
    <Emblem faction={faction} /> <strong>{faction.name}</strong>: {children}
  </p>
);
