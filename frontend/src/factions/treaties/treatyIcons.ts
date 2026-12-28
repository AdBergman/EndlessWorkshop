/** The pictures that the game has of its treaties, by their keys. */
const files: Record<string, string> = {
  Declaration_CloseBorders: "other/UI_Diplomacy_ClosedBorders",
  Declaration_Compliment: "other/UI_Diplomacy_Compliment",
  Declaration_EmbraceCoralSymbiosis: "other/UI_Diplomacy_EmbraceCoralBlessing",
  Declaration_FactionQuest_Aspect_Chapter06AStep02: "quests/UI_Diplomacy_CoralRejection",
  Declaration_Insult: "other/UI_Diplomacy_Insult",
  Declaration_JustifiedWar: "other/UI_Diplomacy_JustifiedWar",
  Declaration_OpenBorders: "other/UI_Diplomacy_OpenBorders",
  Declaration_SendCalledAway: "populations/UI_Population_Buyout",
  Declaration_UnjustifiedWar: "other/UI_Diplomacy_UnjustifiedWar",
  Treaty_ConjoinedResearch: "other/UI_Diplomacy_ConjoinedResearch",
  Treaty_ImmigrationCustoms: "other/UI_Diplomacy_ImmigrationCustom",
  Treaty_JointMilitary: "other/UI_Diplomacy_JoinMilitary",
  Treaty_MapExchange: "other/UI_Diplomacy_MapExchange",
  Treaty_NonAggression: "other/UI_Diplomacy_NonAgression",
  Treaty_ShareCoralExploitation: "other/UI_Diplomacy_CoralSymbiosis",
  Treaty_SharedResearch: "other/UI_Diplomacy_SharedResearch",
  Treaty_SharedVictory: "other/UI_Diplomacy_SharedVictory",
  Treaty_VisionExchange: "other/UI_Diplomacy_VisionExchanged",
};

/** Undefined where the game has none. */
export function treatyIcon({ key }: { key: string }): { src: string } | undefined {
  const file = files[key];
  return file ? { src: `/svg/${file}.svg` } : undefined;
}
