import { giftInWords } from "@/game/giftWords";
import { whoHas } from "@/game/forWhom";
import { plainText } from "@/game/plainText";
import { beginsLater, type Step, type WorkedOut } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import { inPageOrder, questOf } from "@/game/technologies/words";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import type { CsvValue } from "@/parts/csv";

interface TakenNeeds {
  factions: Ref[];
  plan?: OpenPlan;
}

const inOneCell = (words: (string | undefined)[]) => words.join("; ");
const namesOf = (some: Ref[]) => inOneCell(some.map(({ name }) => name));

/** The rows of Research as a spreadsheet wants them: one value in each cell, and the keys of the game. */
export const takenRows = (technologies: Technology[], { factions, plan }: TakenNeeds): CsvValue[][] => [
  [
    ...["Key", "Technology", "Faction", "Field", "Era", "Lowest price", "Unlocks", "Keys of the unlocks", "Effect", "Requires", "Exclusive with", "Quest"],
    ...(plan ? ["Place in the plan"] : []),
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
      ...(plan ? [plan.isStarting(ref) ? "Known" : plan.stepOf(ref)?.place] : []),
    ];
  }),
];

/** The order of a plan, with its sums. */
export const plannedRows = (plan: WorkedOut): CsvValue[][] => [
  ["Key", "Place", "Technology", "Field", "Era", "Unlocks", "Price", "Sum", ...knownColumn(plan).title],
  ...plan.steps.map((step) => {
    const { planned, technology, place, price, sum } = step;
    return [
      ...[planned.key, place, planned.name, technology?.field, technology?.era],
      technology && inOneCell(inPageOrder(technology.unlocks).map((unlock) => unlock.thing?.name ?? unlock.name)),
      ...[price, place && sum, ...knownColumn(plan).cell(step)],
    ];
  }),
];

/** How many technologies are known before each one, where nobody would know it: in a plan that begins in the middle of a game. */
export function knownColumn(plan: WorkedOut) {
  const isThere = beginsLater(plan);
  return {
    title: isThere ? ["Already researched"] : [],
    cell: ({ place }: Step): CsvValue[] => (isThere ? [place && plan.known + place - 1] : []),
  };
}
