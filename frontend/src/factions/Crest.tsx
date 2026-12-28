import { FactionDot } from "@/game/FactionDot";
import styles from "./Crest.module.css";

/** The game's signs for how a faction is played. Three factions have none in our files. */
const crests: Record<string, string> = {
  Faction_Aspect: "Aspect",
  Faction_KinOfSheredyn: "KinOfSheredyn",
  Faction_LastLord: "LastLord",
  Faction_Mukag: "Mukag",
  Faction_Necrophage: "Necrophage",
};

/** The sign of a faction, or its dot, larger. */
export function Crest({ faction }: { faction: { key: string } }) {
  const crest = crests[faction.key];
  return (
    <span className={styles.crest}>
      {crest ? <img src={`/svg/factions/UI_MajorFaction_Archetype_${crest}.svg`} alt="" /> : <FactionDot faction={faction} />}
    </span>
  );
}
