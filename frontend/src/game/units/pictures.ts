import type { PathUnit } from "./paths";

/** The picture of each line of units, by the key of its first form. A line without one is not here. */
export const pictures: Record<string, string> = {
  Unit_Aspect_Giant: "aspects_flying",
  Unit_Aspect_Ranged: "aspects_ranged",
  Unit_Aspect_Scout: "aspects_swarm",
  Unit_Aspect_Support: "aspects_cavalry",
  Unit_KinOfSheredyn_Archer: "kin_ranged",
  Unit_KinOfSheredyn_Chosen: "kin_juggernaught",
  Unit_KinOfSheredyn_Faithful: "kin_herald",
  Unit_KinOfSheredyn_Legionary: "kin_infantry",
  Unit_KinOfSheredyn_Messenger: "kin_cavalry",
  Unit_LastLord_DustBishopChariot: "lords_juggernaught_ranged",
  Unit_LastLord_DustLord: "lords_flying",
  Unit_LastLord_Stalwart: "lords_stalwart",
  Unit_LastLord_Thrall: "lords_infantry",
  Unit_MinorFaction_Ametrine: "ametrine",
  Unit_MinorFaction_Blackhammer: "blackhammers",
  Unit_MinorFaction_DaughterOfBor: "daughters_of_bor",
  Unit_MinorFaction_Foundling: "foundlings",
  Unit_MinorFaction_Gorog: "gorog",
  Unit_MinorFaction_GreenScion: "green_scions",
  Unit_MinorFaction_HoyAndLadhran: "hoy_and_ladhran",
  Unit_MinorFaction_Hydracorn: "hydracorn",
  Unit_MinorFaction_Noquensii: "noquensii",
  Unit_MinorFaction_Ochling: "ochling",
  Unit_MinorFaction_Oneiroi: "oneiroi",
  Unit_MinorFaction_Sollusk: "sollusk",
  Unit_MinorFaction_TheConsortium: "consortium",
  Unit_MinorFaction_UnseeingSeer: "unseeing_seers",
  Unit_MinorFaction_Xavius: "xavius",
  Unit_Mukag_Melee: "tahuk_infantry",
  Unit_Mukag_Ranged: "tahuk_wrath",
  Unit_Mukag_Scout: "tahuk_cavalry_ranged",
  Unit_Mukag_Support: "tahuk_ranged",
  Unit_Necrophage_Behemoth: "necrophages_juggernaught",
  Unit_Necrophage_Necrodrone: "necrophages_flying",
  Unit_Necrophage_Spitter: "necrophages_ranged",
  Unit_Necrophage_Swarm_Larva: "necrophages_swarm",
};

export const files = import.meta.glob<string>("./pictures/*.webp", { eager: true, query: "?url", import: "default" });

/** By the key of its first form. */
export function pictureOfLine(key: string): string | undefined {
  const picture = pictures[key];
  return picture && files[`./pictures/${picture}.webp`];
}

/** Every form of a line has the picture of the line, as long as its class stays the same: a larva can become a Behemoth. */
export function pictureOf(unit: PathUnit): string | undefined {
  const isAnother = (form: PathUnit) => form.unitClass.key !== unit.unitClass.key;
  const line = unit.path.slice(unit.path.findLastIndex(isAnother) + 1);
  return pictureOfLine(line[0].ref.key);
}
