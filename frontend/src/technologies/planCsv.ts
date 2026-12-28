import { isOfUse, isOfUseToo, playerOf } from "@/game/buildings/forPlayer";
import { limitInWords } from "@/game/buildings/words";
import type { CitiesAnswer } from "@/game/cityTypes";
import { giftInWords } from "@/game/giftWords";
import { yieldsIn } from "@/game/helpsWith";
import { load } from "@/game/load";
import { plainText } from "@/game/plainText";
import type { WorkedOut } from "@/game/plan/plan";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import type { CsvValue } from "@/parts/csv";
import { findBuilding, priceOf } from "./openedBuildings";
import { openedBy, type PlanList } from "./planLists";
import { kindsOfUnlock } from "./words";

/* The lists of a plan as files. Players have sheets that read them, so their headings and names stay as they are. */

/** The rows of a list, the headings first. What the list needs is loaded already, or on the way. */
export async function rowsOf(list: PlanList, plan: WorkedOut, faction: MajorFaction | undefined): Promise<CsvValue[][]> {
  switch (list) {
    case "order":
      return [["Name", "Era", "Type", "Unlocks", "Description", "Place", "Price", "Sum"], ...orderRows(plan)];
    case "improvements":
      return [["Era", "Name", "Description Lines", "Unique", "Cost"], ...(await buildingRows(list, plan, faction))];
    case "districts":
      return [["Era", "Name", "Description Lines"], ...(await buildingRows(list, plan, faction)).map((row) => row.slice(0, 3))];
    case "units":
      return [["Era", "Name", "Class", "Tier", "Health", "Defense", "Damage", "Movement", "Upkeep"], ...(await unitRows(plan))];
  }
}

const inOneCell = (parts: string[]) => parts.join("; ");

const orderRows = ({ steps }: WorkedOut): CsvValue[][] =>
  steps.map(({ planned, technology, place, price, sum }) => [
    planned.name,
    technology?.era,
    technology?.field,
    technology && inOneCell(unlocksOf(technology)),
    technology && inOneCell([...technology.effects.map(plainText), ...technology.gives.map(giftInOneLine)]),
    place,
    price,
    place && sum,
  ]);

/** "Build Works, Bridge", "Landscaping: Build Dam". */
const unlocksOf = ({ unlocks }: Technology) =>
  kindsOfUnlock.flatMap(({ title, colon = "", isOne }) => {
    const names = unlocks.filter(isOne).map(({ thing, name }) => thing?.name ?? name);
    return names.length > 0 ? `${title}${colon} ${names.join(", ")}` : [];
  });

const giftInOneLine = (gift: Technology["gives"][number]) => Object.values(giftInWords(gift)).join(" ");

async function buildingRows(list: "improvements" | "districts", plan: WorkedOut, faction?: MajorFaction): Promise<CsvValue[][]> {
  const cities = await load<CitiesAnswer>("/cities");
  const player = playerOf(faction, cities.districts);
  return openedBy(plan, list).map(({ thing, technology }) => {
    const { building, district } = findBuilding(thing.key, cities);
    if (!building) return [technology.era, thing.name];
    const lines = [
      ...building.effects.map((line) => {
        const isLost = !isOfUse(player, line.districts, yieldsIn(line.text));
        return `${plainText(line)}${isLost ? ` (of no use to the ${faction?.name})` : ""}`;
      }),
      ...building.givesUnits.map(({ unit, amount }) => `${amount} ${unit.name}, once`),
      ...(district?.adjacency.filter((line) => isOfUseToo(line, player)).map(plainText) ?? []),
    ];
    return [technology.era, thing.name, inOneCell(lines), limitInWords(building), priceOf(building).replaceAll("\u00a0", " ")];
  });
}

async function unitRows(plan: WorkedOut): Promise<CsvValue[][]> {
  const { units } = await load<UnitsAnswer>("/units");
  return openedBy(plan, "units").map(({ thing, technology }) => {
    const unit = units.find(({ ref }) => ref.key === thing.key);
    const combat = unit?.combat ?? undefined;
    return [
      technology.era,
      thing.name,
      unit?.unitClass.name,
      unit && (unit.tier || "Base"),
      combat?.health,
      combat?.defense,
      combat && damage(combat),
      combat?.movement,
      unit?.upkeep ?? undefined,
    ];
  });
}

/** What the files of these factions have always been called. */
const wordsInFiles: Record<string, string> = {
  Aspects: "aspects",
  "Kin of Sheredyn": "kin",
  "Last Lords": "lords",
  Necrophage: "necrophages",
  Tahuks: "tahuk",
};

export function fileNameOf(list: PlanList, faction: { name: string }): string {
  const word = wordsInFiles[faction.name] ?? faction.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `endless-workshop-${word}-${list === "order" ? "techs" : list}.csv`;
}
