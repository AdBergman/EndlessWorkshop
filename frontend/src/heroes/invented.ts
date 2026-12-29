import { heroes as backendAnswer } from "@/game/answers/heroes";
import type { Hero, HeroesAnswer, HeroNumbers } from "@/game/heroTypes";
import type { EffectLine, Kind, Ref, Source } from "@/game/types";

/* The invented answer of the backend with more heroes, so that every group of the page has some. For tests. */

const ref = (kind: Kind, name: string, key = name): Ref => ({ kind, key, name });
const lines = (...texts: string[]): EffectLine[] => texts.map((text) => ({ text: [{ text }] }));

const lanterns = ref("majorFaction", "Lantern Guild", "Faction_Lantern");
const reeds = ref("majorFaction", "Reed Folk", "Faction_Reed");
const moss = ref("minorFaction", "Mosslings");

const market: Source = { way: "market", sometimes: false, onlyFor: [] };
const draft: Source = { way: "draw", sometimes: false, onlyFor: [] };
const quest = (name: string, ...onlyFor: Ref[]): Source => ({ way: "quest", from: ref("quest", name), sometimes: false, onlyFor });

interface Differences extends Partial<Omit<Hero, "start" | "withGear">> {
  start?: Partial<HeroNumbers>;
  withGear?: Partial<HeroNumbers>;
}

function hero(name: string, { start, withGear, ...differences }: Differences): Hero {
  const pike = backendAnswer.heroes.find((one) => one.ref.key === "Hero_Pike")!;
  return { ...pike, ref: ref("hero", name), ...differences, start: { ...pike.start, ...start }, withGear: { ...pike.withGear, ...withGear } };
}

const naps = ref("councilorEffect", "Long Naps");
const warmHome = ref("trait", "Warm Home", "HeroTrait_Warm_Home");
const reader = ref("trait", "Reader");
const tree = ref("heroSkillTree", "Both", "Tree_Both");
const fisherTrees = [ref("heroSkillTree", "Tree of Nets", "Tree_Net"), tree];
const spark = ref("heroSkill", "Spark", "Skill_Spark");
const nod = ref("heroSkill", "Nod", "Skill_Nod");
const lanternTree = backendAnswer.trees.find(({ type }) => type === "faction")!;

export const invented: HeroesAnswer = {
  ...backendAnswer,
  heroes: [
    ...backendAnswer.heroes,
    hero("Wick", { faction: lanterns, sources: [market], councilorEffect: naps, traits: [reader, warmHome], trees: fisherTrees, withGear: { might: 6, intuition: 2 } }),
    hero("Amber", { faction: lanterns, sources: [draft], drawnWithPopulation: true, trees: fisherTrees }),
    hero("Bulrush", { faction: reeds, sources: [quest("A Gift", lanterns)] }),
    hero("Sedge", { faction: reeds, heroClass: "Lamplighter", gear: [ref("equipment", "Silver Snuffer", "Equipment_Snuffer")], sources: [draft], drawnWithPopulation: true }),
    hero("Rush", { faction: reeds, start: { damageMin: 2, damageMax: 5 }, sources: [quest("Low Water", reeds), quest("High Water", reeds)] }),
    hero("Fenn", { faction: moss, sources: [market, draft] }),
    hero("Loam", { faction: moss, sources: [market, draft], drawnWithPopulation: true }),
  ],
  traits: [
    ...backendAnswer.traits,
    { ref: reader, effects: lines("+10% Stories on Hero"), counted: false },
  ],
  councilorEffects: [
    ...backendAnswer.councilorEffects,
    {
      ref: naps,
      seat: "Seat Warmer",
      yields: [{ of: "science", amount: 2, districts: [] }],
      effects: [
        ...lines("+1 Pillow", "+2 Blankets"),
        { text: [{ text: "+3 " }, { text: " Soup", icon: "FoodColored" }], change: { how: "gives", of: ["food"] } },
        ...lines("+4 Slippers", "-5 Alarms"),
        { text: [{ text: "+2 " }, { text: " Naps", icon: "HealthColored" }] },
        { text: [{ text: "+2 " }, { text: " Dreams", icon: "ScienceColored" }], change: { how: "gives", of: ["science"] } },
      ],
    },
  ],
  trees: [
    ...backendAnswer.trees.filter((one) => one !== lanternTree),
    { ...lanternTree, levels: [...lanternTree.levels, { level: 8, skills: [nod] }] },
    { ref: ref("heroSkillTree", "Reeds"), type: "faction", faction: reeds, levels: [{ level: 8, skills: [nod] }] },
    { ref: tree, type: "synergy", faction: lanterns, heroClass: "Fisher", levels: [{ level: 4, skills: [spark] }] },
  ],
  skills: [
    ...backendAnswer.skills,
    { ref: spark, level: 4, effects: lines("Lights a pipe"), needs: [], replacedBy: [] },
    { ref: nod, level: 8, effects: lines("Agrees"), needs: [], replacedBy: [] },
  ],
};
