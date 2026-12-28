import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Emblem } from "@/game/Emblem";
import type { EmpireName } from "./empires";
import styles from "./ReportPage.module.css";

/**
 * The name of an empire, which leads to its faction. A link without the preview that others have: that would ask the server for a word of
 * the report as soon as somebody points at it.
 */
export function EmpireLabel({ empire: { faction, name, isYou } }: { empire: EmpireName }) {
  return (
    <span className={styles.empire}>
      <Emblem faction={faction} />
      {faction ? <Link to={addressOf(faction)}>{name}</Link> : name}
      {isYou && <span> (you)</span>}
    </span>
  );
}
