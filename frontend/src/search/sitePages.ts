/** A page of the site, or a part of one, that is no thing of the game. The server does not know it, so it is found here. */
export interface SitePage {
  name: string;
  address: string;
  line: string;
}

/** Who asks for it types one of the `words`, and maybe some that stand beside them. */
interface Words {
  words: string[];
  beside: string[];
}

const winning = "/codex?view=winning";

const sitePages: (SitePage & Words)[] = [
  {
    name: "Winning",
    address: winning,
    line: "Every way to win a game, and what each of them asks for",
    words: ["win", "wins", "winning", "won", "victory", "victories"],
    beside: ["path", "paths", "way", "ways", "condition", "conditions", "goal", "goals", "type", "types"],
  },
  {
    name: "The paths to victory",
    address: `${winning}#paths`,
    line: "What each of them asks for and gives, and the Day of Reckoning, on which you choose one",
    words: ["path", "paths", "reckoning"],
    beside: ["day", "victory"],
  },
  {
    name: "Difficulty",
    address: `${winning}#difficulty`,
    line: "What the computer players may do, and what they get more",
    words: ["difficulty", "difficulties"],
    beside: ["ai", "computer", "player", "players", "level", "levels", "bonus", "bonuses"],
  },
  {
    name: "Game speed",
    address: `${winning}#speed`,
    line: "The turns, the Tidefalls and the prices at each speed",
    words: ["speed", "speeds"],
    beside: ["fast", "slow", "normal", "endless"],
  },
];

/** "how do I win the game". */
const smallWords = /^(a|and|are|can|do|does|for|game|how|i|in|is|of|on|the|there|to|what|when|which|you)$/;

/** A word can be typed without its end. Fewer than four letters begin too many others: "win" is not yet a winter. */
const isTyped = (typed: string, word: string) => typed === word || (typed.length > 3 && word.startsWith(typed));

export function sitePagesFor(question: string): SitePage[] {
  const typed = question.toLowerCase().split(/[^a-z]+/).filter((word) => word && !smallWords.test(word));
  const fits = (word: string, words: string[]) => words.some((one) => isTyped(word, one));
  return sitePages.filter(
    ({ words, beside }) => typed.some((word) => fits(word, words)) && typed.every((word) => fits(word, [...words, ...beside])),
  );
}
