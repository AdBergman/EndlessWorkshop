import { factionColor } from "./factionColor";
import styles from "./FactionDot.module.css";

interface FactionDotProps {
  faction: { key: string } | undefined;
  /** What it means, where no words beside it say it: "Only Aspects". */
  says?: string;
}

export function FactionDot({ faction, says }: FactionDotProps) {
  const label = says ? { role: "img", "aria-label": says, title: says } : undefined;
  return <i {...label} className={styles.dot} style={{ background: factionColor(faction) }} />;
}
