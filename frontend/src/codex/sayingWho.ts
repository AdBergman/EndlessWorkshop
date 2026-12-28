import type { EffectLine } from "@/game/types";

/** "Recovers Health equal to 25% of the Damage dealt" */
const inReturn = /^(Recovers|Gains) .*of the +Damage dealt/;

/**
 * What a bad status gives for Damage goes to whoever deals it, and not to the Unit that has the status. The game's lines leave that out. A good
 * status with such a line means its own Unit, so nothing changes where that is not known.
 */
export function sayingWho(lines: EffectLine[], isBad?: boolean): EffectLine[] {
  if (!isBad) return lines;
  return lines.map((line) => {
    const [first, ...rest] = line.text;
    const words = line.text.map((piece) => piece.text ?? "").join("").replace(/\s+/g, " ");
    if (!first?.text || !inReturn.test(words)) return line;
    // Under a line such as "When this Unit is attacked:" it is clear who hits whom.
    const who = line.under ? "The attacker" : "Whoever hits this Unit";
    return { ...line, text: [{ ...first, text: `${who} ${first.text[0].toLowerCase()}${first.text.slice(1)}` }, ...rest] };
  });
}
