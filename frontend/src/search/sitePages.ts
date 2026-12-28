/** A page of the site, or a part of one, that is no thing of the game. The server does not know it, so it is found here. */
export interface SitePage {
  name: string;
  /** The section of the site in which it is. Absent: it stands beside them. */
  section?: "Cities" | "Codex" | "Factions" | "Units";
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
}

const winning = "/codex?view=winning";

const sitePages: (SitePage & Words)[] = [
  {
    name: "Winning",
    section: "Codex",
    address: winning,
    line: "Every way to win a game, and what each of them asks for",
    words: ["win", "wins", "winning", "won", "victory", "victories"],
    beside: ["path", "paths", "way", "ways", "condition", "conditions", "goal", "goals", "type", "types"],
    withAnything: ["win", "victory"],
  },
  {
    name: "The paths to victory",
    section: "Codex",
    address: `${winning}#paths`,
    line: "What each of them asks for and gives, and the Day of Reckoning, on which you choose one",
    words: ["path", "paths", "reckoning"],
    beside: ["day", "victory"],
  },
  {
    name: "Difficulty",
    section: "Codex",
    address: `${winning}#difficulty`,
    line: "What the computer players may do, and their bonuses",
    words: ["difficulty", "difficulties"],
    beside: ["ai", "computer", "player", "players", "level", "levels", "bonus", "bonuses"],
  },
  {
    name: "Game speed",
    section: "Codex",
    address: `${winning}#speed`,
    line: "The turns, the Tidefalls and the prices at each speed",
    words: ["speed", "speeds"],
    beside: ["fast", "slow", "normal", "endless"],
  },
  {
    name: "Custom faction",
    section: "Factions",
    address: "/factions?view=custom",
    line: "Every trait for a faction of your own: what it does, what it costs and what it cannot go with",
    words: ["custom", "trait", "traits"],
    beside: ["faction", "factions", "own", "my", "your", "make", "create", "build", "points"],
    questions: ["own faction", "my own faction", "make my own faction"],
  },
  {
    name: "How Approval works",
    section: "Cities",
    address: "/cities?helps=approval",
    isForAFaction: true,
    line: "What raises and lowers it, what each level gives, and everything that helps with it",
    words: ["approval", "unhappy", "unhappiness", "happiness"],
    beside: ["work", "works", "level", "levels", "raise", "raises", "lower", "lowers", "more", "low", "high", "city", "cities"],
    questions: ["too many cities"],
  },
  {
    name: "How a fight works",
    section: "Units",
    address: "/units?explain=fight",
    line: "How damage, Defense and Retaliation are worked out",
    words: ["fight", "fights", "damage", "defense", "retaliate", "retaliation"],
    beside: ["work", "works", "unit", "units", "battle", "combat"],
  },
  {
    name: "All icons",
    section: "Codex",
    address: "/codex?view=effects&show=icons",
    line: "The abilities and statuses by their icons: what the one on your Unit means",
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

/** A word can be typed without its end. Fewer than four letters begin too many others: "win" is not yet a winter. */
const isTyped = (typed: string, word: string) => typed === word || (typed.length > 3 && word.startsWith(typed));

/** @param isAName something in the game is called exactly that, such as "Victory Gardens". Then a single word is not enough for a page */
export function sitePagesFor(question: string, isAName = false): SitePage[] {
  const typed = question.toLowerCase().split(/[^a-z]+/).filter((word) => word && !smallWords.test(word));
  const fits = (word: string, words: string[]) => words.some((one) => isTyped(word, one));
  const isAsked = (questions: string[]) => typed.length > 1 && questions.some((one) => one.startsWith(typed.join(" ")));
  return sitePages.filter(
    ({ words, beside, questions = [], withAnything = [] }) =>
      isAsked(questions) ||
      (!isAName && typed.some((word) => fits(word, withAnything))) ||
      (typed.some((word) => fits(word, words)) && typed.every((word) => fits(word, [...words, ...beside]))),
  );
}
