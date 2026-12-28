import styles from "./FactionDot.module.css";

/** Colours of this site, not of the game, so that a faction is found at a glance in a table. */
const colors: Record<string, string> = {
  Faction_AlternateNecrophage: "#7fae5e",
  Faction_Aspect: "#b49cf3",
  Faction_KinOfSheredyn: "#70afff",
  Faction_LastLord: "#ef8079",
  Faction_Mukag: "#55d7df",
  Faction_Necrophage: "#b0d67a",
  Faction_SandShaper: "#f0d264",
  Faction_UnitedEmpire: "#a9c1e8",
};

const otherColor = "#e4ae70";

interface FactionDotProps {
  faction: { key: string } | undefined;
  /** What it means, where no words beside it say it: "Only Aspects". */
  says?: string;
}

export function FactionDot({ faction, says }: FactionDotProps) {
  const label = says ? { role: "img", "aria-label": says, title: says } : undefined;
  return <i {...label} className={styles.dot} style={{ background: colors[faction?.key ?? ""] ?? otherColor }} />;
}
