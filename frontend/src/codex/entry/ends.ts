import type { Cause, StatusEnd, StatusFacts, ThingAnswer } from "@/game/codexTypes";
import type { EffectLine } from "@/game/types";
import { anyOf, textInWords } from "@/game/words";

const ownTurn = "it is the turn of this Unit's empire";

/**
 * When the game takes a status away, whatever has brought it. Undefined where it has no such rule, and where the game's own lines tell of it:
 * "When moving during Battle: Removes Heavy Strike". The encyclopedia says the same: sameWords.json has the cases for both.
 */
export function endByRule({ ends = [] }: Pick<StatusFacts, "ends">): string | undefined {
  const own = ends.filter(({ on }) => on === "itself");
  const has = (when: string, ...onlyIf: string[]) => own.some((end) => end.when === when && `${end.onlyIf}` === `${onlyIf}`);
  const asks = (words: RegExp) => ends.flatMap(({ onlyIf }) => onlyIf).map((one) => words.exec(one)).find(Boolean);

  if (has("at the end of the round", "it is not the turn of this Unit's empire")) return "It ends at the latest when the enemy's Battle Round ends.";
  // Every Unit that has it hears of a hit, whoever hits whom.
  if (has("after the hit") && has("at the end of the round", ownTurn))
    return "It ends for all friendly Units after the first hit, and at the latest with this Unit's own Battle Round.";
  if (has("at the start of the round", ownTurn)) return "It ends when this Unit's next Battle Round begins, or earlier when something takes it away.";
  // An attack brings an effect of the same name with it, which goes only after this has been asked.
  if (own.some(({ when, onlyIf }) => when === "at the start of the round" && onlyIf.includes(ownTurn)) && asks(/^this Unit does not have the effect of /))
    return "It ends when one of this Unit's own Battle Rounds begins. After an attack it holds for the whole next one.";
  if (asks(/^no enemy Unit stands beside this Unit$/)) return "It stays as long as an enemy Unit stands beside this Unit.";
  const fewer = asks(/^the number of enemy Units beside this Unit is at most (\d+)$/);
  if (fewer) return `It stays as long as ${Number(fewer[1]) + 1} or more enemy Units stand beside this Unit.`;
  const helper = asks(/^no friendly Unit beside the acting Unit has the status (.+)$/);
  return helper ? `It stays as long as a friendly Unit with the status ${helper[1]} stands beside this Unit.` : undefined;
}

/** When a status ends, from its own rules and from what brings it. */
export function howItEnds({ status, broughtBy = [] }: Pick<ThingAnswer, "status" | "broughtBy">): string[] {
  if (!status) return [];
  const { turns, forGood, ends = [], inBattle } = status;
  const usual = endByRule(status) ?? (inBattle ? endOfBattle(broughtBy, ends) : forGood ? "It stays until something takes it away." : undefined);
  if (usual) return [usual];
  const isKnown = ends.length > 0 || turns !== undefined || broughtBy.some((cause) => cause.forGood || cause.turns !== undefined);
  return isKnown ? [] : ["How long it stays: Not known."];
}

/** Whoever hits a Unit with it uses it up. */
const endsWithAHit = ({ on, when }: StatusEnd) => on === "target" && when === "after the hit";

/** Where a few of the causes differ from the others, their names are said. */
function endOfBattle(causes: Cause[], ends: StatusEnd[]): string | undefined {
  const [forRound, forBattle] = (["round", "battle"] as const).map((lasts) => [
    ...new Set(causes.filter((cause) => cause.lasts === lasts).map(({ by }) => by.name)),
  ]);
  if (forRound.length === 0 && forBattle.length === 0) return undefined;
  const earlier = ends.some(endsWithAHit) ? ", or earlier with a hit that uses it" : "";
  if (forBattle.length === 0) return `It ends with the Battle Round${earlier}.`;
  if (forRound.length === 0) return earlier ? `It ends with the Battle${earlier}.` : "It stays until the Battle ends or something takes it away.";
  if (forBattle.length <= Math.min(3, forRound.length)) return `It ends with the Battle Round (${anyOf(forBattle)}: with the Battle)${earlier}.`;
  if (forRound.length <= 3) return `It ends with the Battle (${anyOf(forRound)}: with the Battle Round)${earlier}.`;
  return "It ends with the Battle Round or with the Battle: that depends on what brings it.";
}

/**
 * "When Battle Round ends: Removes Cumbersome", where the rules of the game take it away at another time: that only the game's text says.
 *
 * @returns the lines without it, and the words of it
 */
export function withoutAWrongEnd(lines: EffectLine[], name: string, { ends = [] }: Pick<StatusFacts, "ends"> = {}): [EffectLine[], string?] {
  const at = lines.findIndex(
    ({ text }, index) => textInWords(text) === "When Battle Round ends:" && lines[index + 1] && textInWords(lines[index + 1].text) === `Removes ${name}`,
  );
  if (at < 0 || ends.length === 0 || ends.some(({ when }) => when === "at the end of the round")) return [lines];
  return [lines.toSpliced(at, 2), `When Battle Round ends: Removes ${name}`];
}
