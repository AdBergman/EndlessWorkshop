import type { Kind, Ref } from "@/game/types";

/** Kinds that still open in the old Codex, with the name of their category there. */
const codexCategories: Partial<Record<Kind, string>> = {
  ability: "abilities",
  action: "actions",
  constructionAction: "actions",
  costModifier: "modifiers",
  councilorEffect: "counciloreffects",
  factionAction: "actions",
  naturalWonder: "naturalwonders",
  partnerEffect: "partnereffects",
  population: "populations",
  status: "statuses",
  trait: "traits",
  victoryCondition: "victoryconditions",
  victoryPath: "victorypaths",
};

/** All the units that a technology opens. */
export const unitsOpenedBy = (technology: Ref) => `/units?view=recruitment&with=${encodeURIComponent(technology.key)}`;

/** Where a thing opens. The only place that knows. What has no page of its own has an entry in the Codex. */
export function addressOf({ kind, key }: Ref): string {
  const safeKey = encodeURIComponent(key);
  if (kind === "majorFaction" || kind === "minorFaction") return `/factions/${safeKey}`;
  if (kind === "treaty") return `/factions?view=treaties&open=${safeKey}`;
  if (kind === "unit") return `/units?open=${safeKey}`;
  // The page finds out which of the three it is. It shows a skill in its tree, and one that stands in several in the list of all.
  if (kind === "hero" || kind === "heroSkill" || kind === "heroSkillTree") return `/heroes?open=${safeKey}`;
  if (kind === "equipment") return `/heroes?view=equipment&open=${safeKey}`;
  if (kind === "technology") return `/tech?open=${safeKey}`;
  if (kind === "district" || kind === "extractor" || kind === "improvement" || kind === "resource") return `/cities?open=${safeKey}`;
  if (kind === "quest") return `/quests/${safeKey}`;
  if (kind === "narrativeEvent") return `/quests/events/${safeKey}`;
  const category = codexCategories[kind];
  return category ? `/codex?category=${category}&entry=${safeKey}` : `/codex?entry=${safeKey}`;
}
