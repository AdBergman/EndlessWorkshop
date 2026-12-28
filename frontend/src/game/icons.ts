import type { Ref } from "./types";

/** Icons of the game by the name the answers use. A new page adds the ones it meets. */
const textIcons: Record<string, { file: string; color?: string; isColoured?: true }> = {
  AttackRange: { file: "unit-abilities/UI_UnitAbility_Ranged_3" },
  Cadavers: { file: "constructibles/UI_SpecialResources_Cadavers", isColoured: true },
  CadaversColored: { file: "constructibles/UI_SpecialResources_Cadavers", isColoured: true },
  Coral: { file: "resources/UI_SpecialResources_Coral", isColoured: true },
  CultureColored: { file: "resources/UI_Common_Resource_Influence", color: "var(--influence)" },
  Curiosity: { file: "quests/UI_QuestCategory_Curiosity" },
  Damage: { file: "heroes/UI_UnitItem_Damage" },
  Defense: { file: "abilities/UI_UnitItem_Defense" },
  Determination: { file: "unit-abilities/UI_HeroStatistic_DexterityAttribute" },
  DustColored: { file: "resources/UI_Common_Resource_Dust", color: "var(--dust)" },
  Experience: { file: "common/UI_Common_ExperiencePoints" },
  Focus: { file: "units/UI_UnitItem_Focus" },
  FoodColored: { file: "constructibles/UI_Common_Resource_Food", color: "var(--food)" },
  Fortification: { file: "common/UI_Common_Fortification", color: "var(--fortification)" },
  FortificationColored: { file: "common/UI_Common_Fortification", color: "var(--fortification)" },
  Health: { file: "units/UI_UnitItem_Health" },
  HealthRegen: { file: "status-effects/UI_UnitItem_HealthRegen" },
  IndustryColored: { file: "constructibles/UI_Common_Resource_Industry", color: "var(--industry)" },
  Intuition: { file: "unit-abilities/UI_HeroStatistic_IntellectAttribute" },
  Luxury: { file: "resources/UI_Common_LuxuryResource" },
  Luxury01: { file: "constructibles/UI_Resource_Luxury_Klak", isColoured: true },
  Luxury02: { file: "constructibles/UI_Resource_Luxury_Hydromiel", isColoured: true },
  Luxury03: { file: "constructibles/UI_Resource_Luxury_FusionOrchid", isColoured: true },
  Luxury04: { file: "constructibles/UI_Resource_Luxury_VelvetHorns", isColoured: true },
  Luxury05: { file: "constructibles/UI_Resource_Luxury_RedSang", isColoured: true },
  Luxury06: { file: "constructibles/UI_Resource_Luxury_Songsilk", isColoured: true },
  Luxury07: { file: "constructibles/UI_Resource_Luxury_DragonRoot", isColoured: true },
  Luxury08: { file: "constructibles/UI_Resource_Luxury_CrystalCap", isColoured: true },
  Luxury09: { file: "constructibles/UI_Resource_Luxury_leviathanIcor", isColoured: true },
  Luxury10: { file: "constructibles/UI_Resource_Luxury_GoldenCoral", isColoured: true },
  Luxury11: { file: "constructibles/UI_Resource_Luxury_DustWater", isColoured: true },
  Luxury12: { file: "constructibles/UI_Resource_Luxury_Yssridil", isColoured: true },
  Luxury13: { file: "constructibles/UI_Resource_Luxury_EmeraldGaz", isColoured: true },
  Luxury14: { file: "constructibles/UI_Resource_Luxury_Skybox", isColoured: true },
  Luxury15: { file: "constructibles/UI_Resource_Luxury_Vilebark", isColoured: true },
  Luxury16: { file: "constructibles/UI_Resource_Luxury_FlowerSpirit", isColoured: true },
  Might: { file: "unit-abilities/UI_HeroStatistic_StrengthAttribute" },
  MilitaryColored: { file: "common/UI_Common_Fortification", color: "var(--fortification)" },
  MoneyColored: { file: "resources/UI_Common_Resource_Dust", color: "var(--dust)" },
  MovementPoints: { file: "status-effects/UI_UnitItem_MovementPoints" },
  Population: { file: "resources/UI_Settlement_PopulationPicto" },
  PopulationCategory_03: { file: "populations/UI_PopulationCategory_3" },
  PublicOpinion: { file: "common/UI_Common_PublicOpinion" },
  PublicOrderColored: { file: "resources/UI_Common_Resource_PublicOrder", color: "var(--approval)" },
  Resilience: { file: "unit-abilities/UI_HeroStatistic_ConstitutionAttribute" },
  ScienceColored: { file: "resources/UI_Common_Resource_Science", color: "var(--science)" },
  Shield: { file: "other/UI_UnitItem_Shield" },
  Strategic01Colored: { file: "constructibles/UI_Resource_Strategic_Titanium", isColoured: true },
  Strategic02Colored: { file: "constructibles/UI_Resource_Strategic_Glasteel", isColoured: true },
  Strategic03Colored: { file: "constructibles/UI_Resource_Strategic_Lazuline", isColoured: true },
  Strategic04Colored: { file: "constructibles/UI_Resource_Strategic_Hyperium", isColoured: true },
  Strategic05Colored: { file: "constructibles/UI_Resource_Strategic_Eeradione", isColoured: true },
  Strategic06Colored: { file: "constructibles/UI_Resource_Strategic_Tthalitine", isColoured: true },
  SubjugationPoints: { file: "resources/UI_SubjugationPoints" },
  Technology: { file: "common/UI_Common_Technology" },
  Territory: { file: "common/UI_Common_Territory" },
  Turn: { file: "common/UI_Common_Turn" },
  VisionRange: { file: "status-effects/UI_UnitItem_Vision" },
};

const unitClassIcons: Record<string, string> = {
  UnitClass_Cavalry: "units/UI_UnitItem_UnitClass_Cavalry",
  UnitClass_CavalryRanged: "units/UI_UnitItem_UnitClass_CavalryRanged",
  UnitClass_Flying: "units/UI_UnitItem_UnitClass_Flying",
  UnitClass_FlyingRanged: "units/UI_UnitItem_UnitClass_FlyingRanged",
  UnitClass_FlyingSwarm: "units/UI_UnitItem_UnitClass_FlyingSwarm",
  UnitClass_Infantry: "constructibles/UI_UnitItem_UnitClass_Melee",
  UnitClass_Juggernaught: "units/UI_UnitItem_UnitClass_Juggernaught",
  UnitClass_JuggernaughtRanged: "units/UI_UnitItem_UnitClass_RangedJuggernaught",
  UnitClass_Ranged: "units/UI_UnitItem_UnitClass_Ranged",
  UnitClass_Swarm: "units/UI_UnitItem_UnitClass_Swarm",
};

/** For all Heroes, whatever their class. */
export const heroIcon = "/svg/common/UI_Common_Hero.svg";

/** By the name that the game gives a class of heroes. */
const heroClassIcons: Record<string, string> = {
  Archer: "heroes/UI_Hero_Class_Archer",
  Caster: "heroes/UI_Hero_Class_Caster",
  Defender: "heroes/UI_Hero_Class_Defender",
  Warrior: "heroes/UI_Hero_Class_Warrior",
};

/** Icons of what an answer names without one, by its key. */
const thingIcons: Record<string, string> = {
  GameDust: "DustColored",
  GameFood: "FoodColored",
  GameIndustry: "IndustryColored",
  GameInfluence: "CultureColored",
  GameScience: "ScienceColored",
  Resource_Luxury02: "Luxury02",
  Resource_Luxury03: "Luxury03",
  Resource_Luxury11: "Luxury11",
  Resource_Specific_Corpse: "CadaversColored",
  Resource_Strategic01: "Strategic01Colored",
  Resource_Strategic02: "Strategic02Colored",
  Resource_Strategic03: "Strategic03Colored",
  Resource_Strategic04: "Strategic04Colored",
  Resource_Strategic05: "Strategic05Colored",
  Resource_Strategic06: "Strategic06Colored",
};

const address = (file: string) => `/svg/${file}.svg`;

/** Undefined for an icon this site has no picture of: the word beside it is enough. */
export function textIcon(name: string) {
  const icon = textIcons[name];
  return icon && { src: address(icon.file), color: icon.color, isColoured: icon.isColoured };
}

export function unitClassIcon(classKey: string): string | undefined {
  const file = unitClassIcons[classKey];
  return file && address(file);
}

export function heroClassIcon(className: string): string | undefined {
  const file = heroClassIcons[className];
  return file && address(file);
}

/** The name of its icon, for a text. */
export const iconOfThing = ({ key }: Ref): string | undefined => thingIcons[key];
