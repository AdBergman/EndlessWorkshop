import type { EffectLine, Piece, Text } from "@/game/types";

/** "Food ×(1 - corrupted District ÷ (the larger of 1 and 2 × District))" */
const share = /^(.+?) ×(\(1 ([+-]) (.+) (\S+) ÷ \(the larger of 1 and ([\d.]+) × \5\)\))$/;
/** "-(5 - what lessens this loss) Approval per Native Population" */
const loss = /^-\((\d+) - what lessens this loss\) */;

const inWords = (text: Text) => text.map((piece) => piece.text ?? piece.link?.name ?? "").join("").replace(/\s+/g, " ").trim();
const formulaOf = ({ text }: EffectLine) => share.exec(inWords(text))?.[2] ?? loss.exec(inWords(text))?.[0].trim();

/** The lines of a thing in words that a player can read: who gets something, and a sentence instead of a formula. */
export const plainLines = (lines: EffectLine[], isBad?: boolean): EffectLine[] => sayingWho(asSentences(lines), isBad);

/** The lines of a thing with a sentence for each formula, and one for all lines that have the same. */
function asSentences(lines: EffectLine[]): EffectLine[] {
  const said = new Set<string>();
  return lines.flatMap((line) => {
    const formula = formulaOf(line);
    if (!formula) return [line];
    const [, , , sign, which, whole, times] = share.exec(inWords(line.text)) ?? [];
    if (!sign) return [{ ...line, text: lossInWords(line.text) }];
    if (said.has(formula)) return [];
    said.add(formula);
    const how = sign === "-" ? "less" : "more";
    const things = lines.filter((other) => formulaOf(other) === formula).map(({ text }) => nameOf(text));
    // Half of all, over so many times all.
    const atHalf = Math.round(50 / Number(times));
    const rest = `, the more of the ${whole}s are ${which}: with half of them ${which}, ${atHalf}% ${how}`;
    return [{ text: [{ text: how === "less" ? "Less " : "More " }, ...listed(things), { text: rest }] }];
  });
}

/** What the game counts with, for a small line below the sentences. */
export const formulasIn = (lines: EffectLine[]): string[] => [
  ...new Set(lines.filter(formulaOf).map((line) => (share.test(inWords(line.text)) ? `×${formulaOf(line)}` : inWords(line.text)).replaceAll("-", "−"))),
];

/** "Takes up to 5 Approval per Native Population, and less where something lessens this loss" */
function lossInWords([first, ...rest]: Text): Text {
  const start = { ...first, text: first.text?.replace(loss, "Takes up to $1 ") };
  return [start, ...rest, { text: ", and less where something lessens this loss" }];
}

const nameOf = (text: Text): Text => text.map((piece) => ({ ...piece, text: piece.text?.replace(/ ×\(.*$/, "").trim() }));

const listed = (things: Text[]): Piece[] =>
  things.flatMap((thing, index) => [...(index === 0 ? [] : [{ text: index === things.length - 1 ? " and " : ", " }]), ...thing]);

/** "Recovers Health equal to 25% of the Damage dealt" */
const inReturn = /^(Recovers|Gains) .*of the +Damage dealt/;

/**
 * What a bad status gives for Damage goes to whoever deals it, and not to the Unit that has the status. The game's lines leave that out. A good
 * status with such a line means its own Unit, so nothing changes where that is not known.
 */
function sayingWho(lines: EffectLine[], isBad?: boolean): EffectLine[] {
  if (!isBad) return lines;
  return lines.map((line) => {
    const [first, ...rest] = line.text;
    if (!first?.text || !inReturn.test(inWords(line.text))) return line;
    // Under a line such as "When this Unit is attacked:" it is clear who hits whom.
    const who = line.under ? "The attacker" : "Whoever hits this Unit";
    return { ...line, text: [{ ...first, text: `${who} ${first.text[0].toLowerCase()}${first.text.slice(1)}` }, ...rest] };
  });
}
