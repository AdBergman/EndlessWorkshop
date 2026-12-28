import { giftInWords } from "@/game/giftWords";
import { whoHas } from "@/game/forWhom";
import { plainText } from "@/game/plainText";
import type { WorkedOut } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import type { CsvValue } from "@/parts/csv";
import { inPageOrder, questOf } from "./words";

interface TakenNeeds {
  factions: Ref[];
  plan?: OpenPlan;
}

const inOneCell = (words: (string | undefined)[]) => words.join("; ");
const namesOf = (some: Ref[]) => inOneCell(some.map(({ name }) => name));

/** The rows of Research as a spreadsheet wants them: one value in each cell, and the keys of the game. */
export const takenRows = (technologies: Technology[], { factions, plan }: TakenNeeds): CsvValue[][] => [
  [
    ...["Key", "Technology", "For whom", "Field", "Era", "Lowest price", "Unlocks", "Keys of the unlocks", "Gives", "Needs", "Not with", "Quest"],
    ...(plan ? ["Place in my plan"] : []),
  ],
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
      ...(plan ? [plan.isStarting(ref) ? "Start" : plan.stepOf(ref)?.place] : []),
    ];
  }),
];

/** The order of a plan, with its sums. */
export const plannedRows = ({ steps }: WorkedOut): CsvValue[][] => [
  ["Key", "Place", "Technology", "Field", "Era", "Unlocks", "Price", "Sum"],
  ...steps.map(({ planned: { key, name }, technology, place, price, sum }) => [
    ...[key, place, name, technology?.field, technology?.era],
    technology && inOneCell(inPageOrder(technology.unlocks).map((unlock) => unlock.thing?.name ?? unlock.name)),
    ...[price, place && sum],
  ]),
];
