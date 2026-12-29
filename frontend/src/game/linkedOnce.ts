import type { EffectLine, Piece } from "./types";

/**
 * The same lines, with each word as a link only where it stands first: one in a row is enough to point at.
 *
 * @param linked what the lines above these link already. The new ones are added
 */
export function linkedOnce(lines: EffectLine[], linked = new Set<string>()): EffectLine[] {
  const once = (piece: Piece): Piece => {
    const { link, ...plain } = piece;
    if (!link) return piece;
    if (linked.has(link.key)) return { ...plain, text: piece.text ?? link.name };
    linked.add(link.key);
    return piece;
  };
  // Of a line with a wrong amount only the right one is printed, and none of its words.
  return lines.map((line) => (line.really && !line.really.leftOpen ? line : { ...line, text: line.text.map(once) }));
}
