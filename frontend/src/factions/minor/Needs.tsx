import type { OtherMeal, Population } from "@/game/factionTypes";
import { needsInWords, withWhom } from "./words";

/** "Eats 4 Food each turn", or what is so for the faction of the reader. */
export function Needs({ people, other }: { people: Population; other?: OtherMeal }) {
  const words = needsInWords(people, other);
  return <p className="muted">{words ? words[0].toUpperCase() + words.slice(1) + withWhom(other) : "What it eats is not known"}</p>;
}
