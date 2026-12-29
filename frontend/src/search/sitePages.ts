/** A page of the site, or a part of one, that is no thing of the game. The server does not know it, so it is found here. */
export interface SitePage {
  name: string;
  /** The section of the site in which it is. Absent: it stands beside them. */
  section?: "Cities" | "Codex" | "Factions" | "Heroes" | "Quests" | "Tech" | "Units";
  address: string;
  line: string;
  /** What it shows can be had by one faction and not by another, and it can be asked for one. */
  isForAFaction?: true;
}

/** Who asks for it types one of the `words`, and maybe some that stand beside them. */
interface Words {
  words: string[];
  beside: string[];
  /** Or one of these questions, whose words alone would mean something else. */
  questions?: string[];
  /** One of these is enough, whatever stands beside it: "win by influence". */
  withAnything?: string[];
  /** Its words alone mean the things themselves. Only who asks how they work is led here. */
  asksHow?: true;
}

const winning = "/codex?view=winning";

const sitePages: (SitePage & Words)[] = [
  {
    name: "Winning",
    section: "Codex",
    address: winning,
    line: "The victory paths and their requirements",
    words: ["win", "wins", "winning", "won", "victory", "victories"],
    beside: ["path", "paths", "way", "ways", "condition", "conditions", "goal", "goals", "type", "types"],
    withAnything: ["win", "victory"],
  },
  {
    name: "Victory paths",
    section: "Codex",
    address: `${winning}#paths`,
    line: "Goals and effects of each path, and the Day of Reckoning",
    words: ["path", "paths", "reckoning"],
    beside: ["day", "victory"],
  },
  {
    name: "Difficulty",
    section: "Codex",
    address: `${winning}#difficulty`,
    line: "Rules and bonuses of the AI at each level",
    words: ["difficulty", "difficulties"],
    beside: ["ai", "computer", "player", "players", "level", "levels", "bonus", "bonuses"],
  },
  {
    name: "Game speed",
    section: "Codex",
    address: `${winning}#speed`,
    line: "Turns, Tidefalls and prices at each speed",
    words: ["speed", "speeds"],
    beside: ["fast", "slow", "normal", "endless"],
  },
  {
    name: "Custom faction",
    section: "Factions",
    address: "/factions?view=custom",
    line: "Every trait with its effect, points and exclusions",
    words: ["custom", "trait", "traits"],
    beside: ["faction", "factions", "work", "works", "own", "my", "your", "make", "create", "build", "points"],
    questions: ["own faction", "my own faction", "make my own faction"],
  },
  {
    name: "Approval",
    section: "Cities",
    address: "/cities?view=approval",
    isForAFaction: true,
    line: "Gains, losses, levels and the City Cap",
    words: ["approval", "unhappy", "unhappiness", "happiness"],
    beside: ["work", "works", "level", "levels", "raise", "raises", "lower", "lowers", "more", "low", "high", "city", "cities"],
    questions: ["too many cities"],
  },
  {
    name: "Adjacency",
    section: "Cities",
    address: "/cities?view=neighbours",
    isForAFaction: true,
    line: "Yields of each District from its neighbors",
    words: ["adjacency", "adjacent", "neighbor", "neighbors", "neighbour", "neighbours", "beside"],
    beside: ["bonus", "bonuses", "yield", "yields", "district", "districts", "work", "works"],
  },
  {
    name: "How a fight works",
    section: "Units",
    address: "/units?explain=fight",
    line: "Damage, Defense and Retaliation",
    words: ["fight", "fights", "damage", "defense", "retaliate", "retaliation"],
    beside: ["work", "works", "unit", "units", "battle", "combat"],
  },
  {
    name: "How research works",
    section: "Tech",
    address: "/tech?explain=research",
    line: "Opening of an Era and technology prices",
    words: ["research", "technology", "technologies", "era", "eras"],
    beside: ["price", "prices", "cost", "costs"],
    asksHow: true,
  },
  {
    name: "How Heroes work",
    section: "Heroes",
    address: "/heroes?explain=heroes",
    line: "Recruitment, the Council, attributes and classes",
    words: ["hero", "heroes", "draft", "council", "councilor", "councilors", "attribute", "attributes", "mercenary", "mercenaries"],
    beside: ["class", "classes"],
    asksHow: true,
  },
  {
    name: "How skills work",
    section: "Heroes",
    address: "/heroes?view=skills&explain=skills",
    line: "Hero Points and skill requirements",
    words: ["skill", "skills", "point", "points"],
    beside: ["hero", "heroes", "tree", "trees"],
    asksHow: true,
  },
  {
    name: "How equipment works",
    section: "Heroes",
    address: "/heroes?view=equipment&explain=equipment",
    line: "Slots, sources and selling",
    words: ["equipment", "item", "items", "gear", "weapon", "weapons", "armor", "accessory", "accessories", "consumable", "consumables"],
    beside: ["hero", "heroes"],
    asksHow: true,
  },
  {
    name: "How Districts work",
    section: "Cities",
    address: "/cities?view=districts&explain=districts",
    isForAFaction: true,
    line: "Level requirements and price",
    words: ["district", "districts"],
    beside: ["level", "levels", "price", "prices"],
    asksHow: true,
  },
  {
    name: "How resources work",
    section: "Cities",
    address: "/cities?view=resources&explain=resources",
    line: "Marketplace prices and Resource Boosters",
    words: ["resource", "resources", "marketplace", "booster", "boosters"],
    beside: ["price", "prices"],
    asksHow: true,
  },
  {
    name: "How quests work",
    section: "Quests",
    address: "/quests?explain=quests",
    line: "Kinds of quests, with their start and their tasks",
    words: ["quest", "quests"],
    beside: ["event", "events"],
    asksHow: true,
  },
  {
    name: "All icons",
    section: "Codex",
    address: "/codex?view=effects&show=icons",
    line: "Abilities and statuses by icon",
    words: ["icon", "icons"],
    beside: ["all", "list", "mean", "means", "unit", "units", "status", "statuses", "ability", "abilities"],
  },
  {
    name: "Mods",
    address: "/mods",
    line: "Mods for the game to download, and how to install them",
    words: ["mod", "mods", "modding"],
    beside: ["install", "download", "pack", "essentials"],
    questions: ["essentials pack"],
  },
  {
    name: "Info",
    address: "/info",
    line: "About Endless Workshop, and where to reach its maker",
    words: ["info", "information"],
    beside: ["about", "site", "this", "endless", "workshop"],
    questions: ["about this site", "about endless workshop", "endless workshop"],
  },
];

/** "how do I win the game". */
const smallWords = /^(a|and|are|can|do|does|for|game|how|i|in|is|of|on|the|there|to|what|when|which|you)$/;

const isHow = (word: string) => word === "work" || word === "works";

/** A word can be typed without its end. Fewer than four letters begin too many others: "win" is not yet a winter. */
const isTyped = (typed: string, word: string) => typed === word || (typed.length > 3 && word.startsWith(typed));

/** @param isAName something in the game is called exactly that, such as "Victory Gardens". Then a single word is not enough for a page */
export function sitePagesFor(question: string, isAName = false): SitePage[] {
  const typed = question.toLowerCase().split(/[^a-z]+/).filter((word) => word && !smallWords.test(word));
  const fits = (word: string, words: string[]) => words.some((one) => isTyped(word, one));
  const isAsked = (questions: string[]) => typed.length > 1 && questions.some((one) => one.startsWith(typed.join(" ")));
  return sitePages.filter(
    ({ words, beside, questions = [], withAnything = [], asksHow }) =>
      isAsked(questions) ||
      (!isAName && typed.some((word) => fits(word, withAnything))) ||
      (typed.some((word) => fits(word, words)) &&
        (!asksHow || typed.some(isHow)) &&
        typed.every((word) => fits(word, [...words, ...beside]) || (asksHow && isHow(word)))),
  );
}
