import type { EffectLine } from "./types";

/** A line of the game for a place without icons and links, on one line and with the right amount: as RightLine shows it. */
export function plainText({ text, really }: Pick<EffectLine, "text" | "really">): string {
  const words = text.map((piece) => piece.text ?? piece.link?.name ?? "").join("");
  const right = really && (really.of ? `${really.of}: ${really.amount}` : really.amount);
  return (right && !really.leftOpen ? right : [words, right].filter(Boolean).join(" ")).replace(/\s+/g, " ").trim();
}
