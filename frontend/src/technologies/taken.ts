import { giftInWords } from "@/game/giftWords";
import { whoHas } from "@/game/forWhom";
import { plainText } from "@/game/plainText";
import { inPageOrder, questOf } from "@/game/technologies/words";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import type { CsvValue } from "@/parts/csv";

const inOneCell = (words: (string | undefined)[]) => words.join("; ");
const namesOf = (some: Ref[]) => inOneCell(some.map(({ name }) => name));

/** The rows of Research as a spreadsheet wants them: one value in each cell, and the keys of the game. */
export const takenRows = (technologies: Technology[], factions: Ref[]): CsvValue[][] => [
  ["Key", "Technology", "Faction", "Field", "Era", "Lowest price", "Unlocks", "Keys of the unlocks", "Effect", "Requires", "Exclusive with", "Quest"],
  ...technologies.map((technology) => {
    const { ref, onlyFor, field, era, lowestPrice, effects, gives, requires, excludes } = technology;
    const unlocks = inPageOrder(technology.unlocks);
    const { source } = questOf(technology) ?? {};
    return [
      ...[ref.key, ref.name, onlyFor.length > 0 ? whoHas(onlyFor, factions) : "All", field, era, lowestPrice],
      inOneCell(unlocks.map(({ thing, name }) => thing?.name ?? name)),
      unlocks.flatMap(({ thing }) => thing?.key ?? []).join(" "),
      inOneCell([...effects.map(plainText), ...gives.map((gift) => Object.values(giftInWords(gift)).join(" "))]),
      ...[namesOf(requires), namesOf(excludes), source?.from?.name ?? source?.name],
    ];
  }),
];
