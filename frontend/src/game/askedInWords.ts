import type { Asking } from "./codexTypes";

/** What stands over those that ask for a thing: the condition in the game's words, or how it comes that they are about it. */
export const askedInWords = ({ words, by }: Asking) =>
  words ?? (by[0].by.kind === "quest" ? "A quest asks for it" : "An effect is about it");
