import { factionColor } from "./factionColor";

/** The emblems of the game that this site has, by the key of a faction. */
const emblems: Record<string, string> = {
  Faction_Aspect: "hero-skills/UI_EmpireSymbol_Aspect01",
  Faction_KinOfSheredyn: "hero-skills/UI_EmpireSymbol_KinOfSheredyn01",
  Faction_LastLord: "hero-skills/UI_EmpireSymbol_LastLord01",
  Faction_Mukag: "hero-skills/UI_EmpireSymbol_Mukag01",
  Faction_Necrophage: "hero-skills/UI_EmpireSymbol_Necrophage01",
  MinorFaction_Ametrine: "hero-skills/UI_MinorEmpireSymbol_Ametrine",
  MinorFaction_Blackhammer: "hero-skills/UI_MinorEmpireSymbol_Blackhammer",
  MinorFaction_DaughterOfBor: "hero-skills/UI_MinorEmpireSymbol_DaughterBor",
  MinorFaction_Foundling: "hero-skills/UI_MinorEmpireSymbol_Foundling",
  MinorFaction_Gorog: "hero-skills/UI_MinorEmpireSymbol_Gorog",
  MinorFaction_GreenScion: "hero-skills/UI_MinorEmpireSymbol_GreenScion",
  MinorFaction_HoyAndLadhran: "hero-skills/UI_MinorEmpireSymbol_HoyLadran",
  MinorFaction_Hydracorn: "hero-skills/UI_MinorEmpireSymbol_Hydracorn",
  MinorFaction_MangroveOfHarmony: "factions/UI_MinorEmpireSymbol_MangroveOfHarmony",
  MinorFaction_Noquensii: "hero-skills/UI_MinorEmpireSymbol_Noquensii",
  MinorFaction_Ochling: "hero-skills/UI_MinorEmpireSymbol_Ochling",
  MinorFaction_Oneiroi: "hero-skills/UI_MinorEmpireSymbol_Oneiroi",
  MinorFaction_Sollusk: "hero-skills/UI_MinorEmpireSymbol_Sollusk",
  MinorFaction_TheConsortium: "hero-skills/UI_MinorEmpireSymbol_Consortium",
  MinorFaction_UnseeingSeer: "hero-skills/UI_MinorEmpireSymbol_UnseeingSeer",
  MinorFaction_Xavius: "hero-skills/UI_MinorEmpireSymbol_Xavius",
};

/** The emblem of a faction and its colour. Undefined where the site has no picture of it: its name stands alone. */
export function emblemOf(faction: { key: string } | undefined): { src: string; color: string } | undefined {
  const file = emblems[faction?.key ?? ""];
  return file ? { src: `/svg/${file}.svg`, color: factionColor(faction) } : undefined;
}
