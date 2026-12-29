import { expect, it } from "vitest";
import { explained, gameWord } from "./gameWords";

const words = (text: string) => explained({ text }).map((piece) => (piece.link ? `[${piece.text}]` : piece.text)).join("");

it("makes links of the words that the game's lines leave alone", () => {
  expect(words("+2 Food per Population on Citizens and Scribes")).toBe("+2 Food per Population on [Citizens] and [Scribes]");
  expect(words(" Dust Upkeep on Unit")).toBe(" Dust [Upkeep] on Unit");
  expect(explained({ text: "on Scribes" })[1].link).toEqual(gameWord("PopulationCategory_03"));
});

it("leaves a longer name whole", () => {
  for (const text of ["Archite Extractor", "Protectorate Slot", "Artisans' Tools", "Citizenship"]) expect(words(text)).toBe(text);
});

it("keeps the picture before the word, and the links of the game", () => {
  const [before, word] = explained({ icon: "PopulationCategory_02", text: " Artisans" });
  expect(before).toEqual({ icon: "PopulationCategory_02", text: " " });
  expect(word).toMatchObject({ icon: undefined, text: "Artisans", link: gameWord("PopulationCategory_02") });
  const piece = { text: "Curiosity", link: { kind: "status", key: "Odd", name: "Odd" } as const };
  expect(explained(piece)).toEqual([piece]);
});
