import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { withoutDoubles } from "@/game/plan/keptPlans";
import { startingOf } from "@/game/plan/plan";
import type { BuildAnswer, DroppedTechnologiesAnswer, Technology } from "@/game/technologyTypes";

/** An order of research from outside: a saved build, or what a player has researched in a game. It is read, and can be kept. */
export interface SharedPlan {
  /** "A shared plan: Fast Dust". */
  title: string;
  /** What it is called once a reader has kept it. Without it like any other plan. */
  keptName?: string;
  /** Undefined when the game has no such faction today. */
  faction?: Named;
  /** The faction as the link calls it. */
  factionWord: string;
  technologies: Named[];
  /** These stood in it more than once. */
  doubles: Named[];
  /** The number of the saved build, and the day it was saved. */
  saved?: { uuid: string; day: string };
}

export function ofBuild(build: BuildAnswer, technologies: Technology[]): SharedPlan {
  const { uuid, selectedFaction, faction, createdAt } = build;
  const givenName = build.name.trim();
  return {
    title: givenName ? `A shared plan: ${givenName}` : "A shared plan",
    keptName: givenName || undefined,
    faction,
    factionWord: selectedFaction,
    // Of one that is gone, what was saved is the key: a kept plan can be shared again and opens the same.
    ...inOrder(
      build.technologies.map(({ stored, technology, oldName }) => technology ?? { key: stored, name: oldName ?? stored }),
      faction,
      technologies,
    ),
    saved: { uuid, day: new Date(`${createdAt}Z`).toLocaleDateString("en-GB", { dateStyle: "long" }) },
  };
}

/**
 * @param order the keys, with a space between them
 * @param dropped the names for the keys that are gone
 */
export function ofGame(
  order: string,
  factionKey: string,
  { factions, technologies, dropped }: { factions: Named[]; technologies: Technology[]; dropped: DroppedTechnologiesAnswer },
): SharedPlan {
  const faction = factions.find(({ key }) => key === factionKey);
  const oldNames = new Map(Object.entries(dropped));
  const nameOf = (key: string) => technologies.find(({ ref }) => ref.key === key)?.ref ?? { key, name: oldNames.get(key) ?? key };
  return {
    title: "From your game",
    keptName: faction && `${faction.name} game`,
    faction,
    factionWord: factionKey,
    ...inOrder(order.split(" ").filter(Boolean).map(nameOf), faction, technologies),
  };
}

/**
 * What a faction has in place of a technology: the same one, or one of its own with the same name. A new version of the game
 * can give a faction its own, and what was saved before is still the one for all.
 */
function versionFor(faction: Named | undefined, { key, name }: Named, technologies: Technology[]): Technology | undefined {
  const own = technologies.filter((technology) => isFor(technology, faction));
  return own.find(({ ref }) => ref.key === key) ?? own.find(({ ref }) => ref.name === name);
}

const named = ({ key, name }: Named): Named => ({ key, name });

function inOrder(saved: Named[], faction: Named | undefined, technologies: Technology[]): Pick<SharedPlan, "technologies" | "doubles"> {
  // What only others have is not gone: the plan says for whom it is not.
  const today = (one: Named) => versionFor(faction, one, technologies) ?? versionFor(undefined, one, technologies);
  const all = saved.map((one) => named(today(one)?.ref ?? one));
  const isDouble = ({ key }: Named, index: number) => all.findIndex((other) => other.key === key) < index;
  return { technologies: withoutDoubles(all), doubles: withoutDoubles(all.filter(isDouble)) };
}

/** The same order for another faction, and what of it that cannot have or has from the start. */
export function forFaction(planned: Named[], faction: Named, technologies: Technology[]) {
  const starting = startingOf(technologies, faction);
  const taken: Named[] = [];
  const given: Named[] = [];
  const cannotHave: Named[] = [];
  for (const one of planned) {
    const version = versionFor(faction, one, technologies);
    if (!version) cannotHave.push(one);
    else if (starting.includes(version)) given.push(version.ref);
    else taken.push(named(version.ref));
  }
  return { technologies: withoutDoubles(taken), given, cannotHave };
}
