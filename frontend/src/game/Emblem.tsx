import type { CSSProperties } from "react";
import styles from "./Emblem.module.css";
import { factionColor } from "./factionColor";

/** The emblems of the game that this site has, by the key of a faction. */
const emblems: Record<string, string> = {
  Faction_Aspect: "EmpireSymbol_Aspect01",
  Faction_KinOfSheredyn: "EmpireSymbol_KinOfSheredyn01",
  Faction_LastLord: "EmpireSymbol_LastLord01",
  Faction_Mukag: "EmpireSymbol_Mukag01",
  Faction_Necrophage: "EmpireSymbol_Necrophage01",
  MinorFaction_Ametrine: "MinorEmpireSymbol_Ametrine",
  MinorFaction_Blackhammer: "MinorEmpireSymbol_Blackhammer",
  MinorFaction_DaughterOfBor: "MinorEmpireSymbol_DaughterBor",
  MinorFaction_Foundling: "MinorEmpireSymbol_Foundling",
  MinorFaction_Gorog: "MinorEmpireSymbol_Gorog",
  MinorFaction_GreenScion: "MinorEmpireSymbol_GreenScion",
  MinorFaction_HoyAndLadhran: "MinorEmpireSymbol_HoyLadran",
  MinorFaction_Hydracorn: "MinorEmpireSymbol_Hydracorn",
  MinorFaction_Noquensii: "MinorEmpireSymbol_Noquensii",
  MinorFaction_Ochling: "MinorEmpireSymbol_Ochling",
  MinorFaction_Oneiroi: "MinorEmpireSymbol_Oneiroi",
  MinorFaction_Sollusk: "MinorEmpireSymbol_Sollusk",
  MinorFaction_TheConsortium: "MinorEmpireSymbol_Consortium",
  MinorFaction_UnseeingSeer: "MinorEmpireSymbol_UnseeingSeer",
  MinorFaction_Xavius: "MinorEmpireSymbol_Xavius",
};

interface EmblemProps {
  faction: { key: string } | undefined;
  /** What it means, where no words beside it say it: "Only Aspects". */
  says?: string;
}

/** The emblem of a faction in its colour. Nothing where the site has no picture of it: its name, or what it says, stands alone. */
export function Emblem({ faction, says }: EmblemProps) {
  const file = emblems[faction?.key ?? ""];
  if (!file) return says && <small>{says}</small>;
  const label = says ? { role: "img", "aria-label": says, title: says } : undefined;
  const style = { "--emblem": `url("/svg/hero-skills/UI_${file}.svg")`, "--color": factionColor(faction) } as CSSProperties;
  return <i {...label} className={styles.emblem} style={style} />;
}
