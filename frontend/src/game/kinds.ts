import type { ListKind } from "./types";

/** What a player calls one thing of a kind, and all of them. The game file has other words for some: a "term", a "point of interest". */
const names: Record<ListKind, [one: string, all: string]> = {
  ability: ["Ability", "Abilities"],
  action: ["Action", "Actions"],
  activeSkill: ["Active Skill", "Active Skills"],
  battleSkill: ["Battle skill", "Battle skills"],
  constructionAction: ["Construction action", "Construction actions"],
  costModifier: ["Price change", "Price changes"],
  councilorEffect: ["Council effect", "Council effects"],
  deed: ["Deed", "Deeds"],
  district: ["District", "Districts"],
  equipment: ["Equipment", "Equipment"],
  eraEffect: ["Era effect", "Era effects"],
  extractor: ["Extractor", "Extractors"],
  factionAction: ["Faction power", "Faction powers"],
  hero: ["Hero", "Heroes"],
  heroSkill: ["Hero's skill", "Skills"],
  heroSkillTree: ["Skill tree", "Skill trees"],
  improvement: ["Improvement", "Improvements"],
  majorFaction: ["Faction", "Factions"],
  minorFaction: ["Minor faction", "Minor factions"],
  narrativeEvent: ["Event", "Events"],
  naturalWonder: ["Natural wonder", "Natural wonders"],
  notable: ["Notable", "Notables"],
  partnerEffect: ["Companion effect", "Companion effects"],
  pointOfInterest: ["Anomaly", "Anomalies"],
  population: ["Population", "Populations"],
  publicOpinion: ["Opinion modifier", "Opinion modifiers"],
  quest: ["Quest", "Quests"],
  resource: ["Resource", "Resources"],
  resourceDeposit: ["Resource deposit", "Resource deposits"],
  status: ["Status", "Statuses"],
  technology: ["Technology", "Technologies"],
  term: ["Word", "Words"],
  terrain: ["Terrain", "Terrains"],
  trait: ["Trait", "Traits"],
  treaty: ["Treaty", "Treaties"],
  unit: ["Unit", "Units"],
  unitClass: ["Unit class", "Unit classes"],
  victoryCondition: ["Goal of a path", "Goals of the paths"],
  victoryPath: ["Path to victory", "Paths to victory"],
};

/** Whether a word of an address is one of them. */
export const isKind = (word: string | null): word is ListKind => !!word && Object.hasOwn(names, word);

/** "Anomaly". */
export const oneOf = (kind: ListKind) => names[kind][0];

/** "Anomalies". */
export const allOfKind = (kind: ListKind) => names[kind][1];

/** "A Hero's skill", "An Ability". */
export function aThingOf(kind: ListKind): string {
  if (kind === "equipment") return "A piece of equipment";
  return `${/^[AEIO]/.test(oneOf(kind)) ? "An" : "A"} ${oneOf(kind)}`;
}
