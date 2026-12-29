import type { ListKind } from "./types";

/** The picture that the game itself uses for a kind, or for most of its things. */
const files: Record<ListKind, string> = {
  ability: "technologies/UI_Technology_UnlockCategory_UnitBonuses",
  action: "common/UI_Common_ArmyAction",
  activeSkill: "common/UI_Common_Battle",
  battleSkill: "common/UI_Common_Battle",
  constructionAction: "common/UI_Common_ArmyAction",
  costModifier: "common/UI_Common_Bribe",
  councilorEffect: "common/UI_Common_HeroInformation",
  deed: "common/UI_Common_Deed",
  district: "factions/UI_Common_District",
  equipment: "common/UI_Common_HeroEquipment",
  eraEffect: "technologies/UI_CityConstructionMode_Units",
  extractor: "technologies/UI_Technology_UnlockCategory_Extractor_Strategic",
  factionAction: "status-effects/UI_EmpireActionTypeMukag_Knowledge01",
  hero: "common/UI_Common_Hero",
  heroSkill: "common/UI_Common_HeroSkills",
  heroSkillTree: "common/UI_Common_HeroSkills",
  improvement: "constructibles/UI_CityConstructionMode_Improvement",
  majorFaction: "quests/UI_QuestCategory_Faction",
  minorFaction: "common/UI_Common_MinorVillage",
  narrativeEvent: "common/UI_Common_NarrativeEvent",
  naturalWonder: "common/UI_Common_Locate",
  notable: "common/UI_Common_Council",
  partnerEffect: "heroes/EntourageRelationTypePartner_Picto",
  pointOfInterest: "constructibles/UI_Common_Anomaly",
  population: "common/UI_Common_Population",
  publicOpinion: "common/UI_Common_PublicOpinion",
  quest: "common/UI_Common_Quest",
  resource: "common/UI_Common_Resources",
  resourceDeposit: "technologies/UI_Technology_UnlockCategory_Extractor_Strategic",
  status: "units/UI_Status_Unit_Reinforced_1",
  technology: "common/UI_Common_Technology",
  term: "common/UI_Common_SpeechBubble",
  terrain: "status-effects/UI_Common_Forest",
  trait: "other/UI_UnitItem_VeterancyStar_Shape",
  treaty: "common/UI_Common_Diplomacy",
  unit: "common/UI_Common_Unit",
  unitClass: "units/UI_UnitItem_UnitClass_Ranged",
  victoryCondition: "common/UI_Common_Victory",
  victoryPath: "common/UI_Common_Victory",
};

export const kindIcon = (kind: ListKind) => `/svg/${files[kind]}.svg`;

/** What is chosen before a game: how long it takes. */
export const speedIcon = "/svg/common/UI_Common_Turn.svg";
