import type { ReactNode } from "react";
import { Hint } from "@/parts/Hint";
import { gameWord, type GameWord } from "./gameWords";
import { ThingPreview } from "./ThingLink";

/** What the game says about a word of its own, where the page writes it: in a heading, or before a choice. */
export const aboutWord = (of: GameWord) => <ThingPreview thing={gameWord(of)} />;

export const Word = ({ of, children }: { of: GameWord; children: ReactNode }) => <Hint content={aboutWord(of)}>{children}</Hint>;
