import { createContext } from "react";
import type { EffectLine, Piece, StatusWords } from "./types";

/** What stands in brackets behind some names of statuses, by the piece of text with the name. */
export const StatusMentions = createContext<ReadonlyMap<Piece, string>>(new Map());

/** The first time that these lines name a status, with what it does. After that the name is enough. */
export function firstMentions(lines: EffectLine[], words: StatusWords): Map<Piece, string> {
  const mentions = new Map<Piece, string>();
  const named = new Set<string>();
  for (const piece of lines.flatMap(({ text }) => text)) {
    const key = piece.link?.kind === "status" ? piece.link.key : undefined;
    if (!key || named.has(key)) continue;
    named.add(key);
    if (words[key]) mentions.set(piece, words[key]);
  }
  return mentions;
}
