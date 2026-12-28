import { changed, type AddressChanges } from "@/app/useAddress";
import type { Hero, HeroesAnswer, HeroSkill, SkillTree } from "@/game/heroTypes";
import { search, type SearchResult } from "@/game/sentences";
import { factionsOf } from "./heroList";
import { plural } from "./words";

/** The value of the faction filter for heroes that belong to none. */
export const noFaction = "none";

/** The heroes of a faction and of a class. An empty one takes all. */
export const heroesOf = (heroes: Hero[], faction: string, heroClass: string): Hero[] =>
  heroes.filter((hero) => (!faction || (hero.faction?.key ?? noFaction) === faction) && (!heroClass || hero.heroClass === heroClass));

/** What these heroes can learn. Their faction and their class decide it. */
export function skillsOf(heroes: Hero[], { trees, skills }: { trees: SkillTree[]; skills: HeroSkill[] }): HeroSkill[] {
  const own = new Set(heroes.flatMap((hero) => hero.trees.map(({ key }) => key)));
  const keys = new Set(trees.flatMap(({ ref, levels }) => (own.has(ref.key) ? levels.flatMap((one) => one.skills.map(({ key }) => key)) : [])));
  return skills.filter(({ ref }) => keys.has(ref.key));
}

/** Lowest first. */
export const levelsOf = (skills: HeroSkill[]) => [...new Set(skills.map(({ level }) => level))].sort((a, b) => a - b);

/** Where a level stands on the page: "level-4". */
export const placeOfLevel = (level: number) => `level-${level}`;

/** The skills of a hero, with its numbers above them. */
export const skillsAddress = (hero: Hero, open?: string) =>
  changed("/heroes", { view: "skills", faction: hero.faction?.key ?? noFaction, class: hero.heroClass, hero: hero.ref.key, open });

export interface LearnedSkill extends HeroSkill {
  /** Who can learn it, in words: "Last Lords Defenders", "Every hero". */
  learners: string;
  /** What the address says of them, where they are one class, one faction, or one class of one faction. */
  whose?: AddressChanges;
  /** The place of such learners in a column of the tree. 0: one class of one faction. */
  learnersPlace: number;
}

export function withLearners(skills: HeroSkill[], trees: SkillTree[]): LearnedSkill[] {
  const ofFactions = trees.filter(({ type }) => type === "faction");
  return skills
    .map((skill) => ({
      ...skill,
      ...learnersOf(trees.filter(({ levels }) => levels.some((one) => one.skills.some(({ key }) => key === skill.ref.key))), ofFactions),
    }))
    .sort((a, b) => a.ref.name.localeCompare(b.ref.name, "en"));
}

type Learners = Pick<LearnedSkill, "learners" | "learnersPlace" | "whose">;

function learnersOf(trees: SkillTree[], ofFactions: SkillTree[]): Learners {
  if (trees.length === 1) return { ...learnersOfTree(trees[0]), whose: whoseTree(trees[0]) };
  if (trees.length > 0 && ofFactions.every((tree) => trees.includes(tree))) return { learners: "Every hero", learnersPlace: 3 };
  if (trees.length > 0 && trees.every(({ faction }) => faction?.kind === "minorFaction")) {
    return { learners: "Heroes of minor factions", learnersPlace: 1 };
  }
  return { learners: trees.map((tree) => learnersOfTree(tree).learners).join(", "), learnersPlace: 1 };
}

function learnersOfTree({ type, faction, heroClass = "" }: SkillTree): Learners {
  if (type === "class") return { learners: `Every ${heroClass}`, learnersPlace: 2 };
  if (type === "faction") return { learners: faction?.name ?? "Heroes of no faction", learnersPlace: 1 };
  return { learners: faction ? `${faction.name} ${plural(heroClass)}` : `${plural(heroClass)} of no faction`, learnersPlace: 0 };
}

/** What the search finds among the skills of the chosen heroes, and what is not there also among the others. */
export function findSkills(skills: LearnedSkill[], own: HeroSkill[], question: string): SearchResult<LearnedSkill> {
  const keys = new Set(own.map(({ ref }) => ref.key));
  return search(
    question,
    skills,
    ({ ref }) => keys.has(ref.key),
    ({ ref, effects, active, learners }) => ({
      name: ref.name,
      who: [ref.name, learners],
      names: [ref.name, learners, active ? "Active" : ""],
      does: [{ ref, effects }],
    }),
  );
}

/** The list of an address. */
export function skillsFor({ heroes, classes, trees, skills }: HeroesAnswer, params: URLSearchParams) {
  const faction = factionOptions(heroes).find(({ value }) => value === params.get("faction"));
  const heroClass = classes.find(({ name }) => name === params.get("class"))?.name ?? "";
  const learners = heroesOf(heroes, faction?.value ?? "", heroClass);
  const all = withLearners(skills, trees);
  const result = findSkills(all, skillsOf(learners, { trees, skills }), params.get("q") ?? "");
  return { faction, heroClass, learners, all, result };
}

/**
 * An address that names only a skill, or only the tree of a faction or a class. A skill opens in its tree, and one that stands in several in
 * the list of all. The skills have no panel, so what no list has opens beside the heroes. Undefined when the address says all already.
 */
export function fromLink(params: URLSearchParams, { heroes, skills, trees }: HeroesAnswer): AddressChanges | undefined {
  const open = params.get("open");
  if (!open) return undefined;
  if (heroes.some(({ ref }) => ref.key === open)) return params.has("view") ? { view: null } : undefined;
  if (skills.some(({ ref }) => ref.key === open)) {
    const [tree, ...others] = trees.filter(({ levels }) => levels.some((one) => one.skills.some(({ key }) => key === open)));
    return params.get("view") === "skills" ? undefined : { view: "skills", ...(tree && others.length === 0 && whoseTree(tree)) };
  }
  const tree = trees.find(({ ref }) => ref.key === open);
  if (tree) return { view: "skills", open: null, ...whoseTree(tree) };
  return params.get("view") === "skills" ? { view: null } : undefined;
}

const whoseTree = ({ type, faction, heroClass }: SkillTree): AddressChanges => ({
  faction: type === "class" ? null : (faction?.key ?? noFaction),
  class: heroClass,
});

/** The factions of the heroes, for a filter. */
export function factionOptions(heroes: Hero[]) {
  const options = factionsOf(heroes).map(({ kind, key, name }) => ({
    value: key,
    name,
    group: kind === "majorFaction" ? "Major factions" : "Minor factions",
  }));
  return heroes.some(({ faction }) => !faction) ? [...options, { value: noFaction, name: "No faction", group: undefined }] : options;
}
