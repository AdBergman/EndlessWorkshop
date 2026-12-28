import type { Kind, ListKind, Ref } from "@/game/types";
import { changed } from "./useAddress";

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
};

/** Kinds with a place on the page Winning. The place of "Bringer of Peace" is "deed-" and its key. */
const placesOnWinning: Partial<Record<Kind, string>> = {
  deed: "deed",
  victoryCondition: "condition",
  victoryPath: "path",
};

/** The game explains the two ways to win without a path. Winning says the same and more. */
const termsOnWinning = ["GameVictorySupremacy", "GameVictoryScore"];

/** All the units that a technology opens. */
export const unitsOpenedBy = (technology: Ref) => `/units?view=recruitment&with=${encodeURIComponent(technology.key)}`;

/**
 * The way into the new Codex: its contents, the list of a kind, or what a search finds. It stands beside the old one, which has "/codex"
 * until it goes.
 */
export const contentsAddress = ({ q, kind }: { q?: string; kind?: ListKind } = {}) => changed("/codex?view=contents", { kind, q });

/** The new entry of a thing. It stands beside the old Codex, whose own addresses are "/codex?entry=" and "/codex?category=". */
export const entryAddress = ({ key }: Pick<Ref, "key">) => `/codex?view=entry&entry=${encodeURIComponent(key)}`;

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
  if (termsOnWinning.includes(key)) return "/codex?view=winning#other-ways";
  const place = placesOnWinning[kind];
  if (place) return `/codex?view=winning#${place}-${safeKey}`;
  const category = codexCategories[kind];
  return category ? `/codex?category=${category}&entry=${safeKey}` : entryAddress({ key });
}

/** From the new Codex an entry leads to the new ones. Everywhere else these links still lead to the old ones. */
export const addressInCodex = (thing: Ref) => (isInCodex(thing.kind) ? entryAddress(thing) : addressOf(thing));

/** Whether the Codex is the place for such a thing. The others open on a page of their own. */
export const isInCodex = (kind: Kind) => kind in codexCategories || addressOf({ kind, key: "", name: "" }) === entryAddress({ key: "" });
