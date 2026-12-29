import { isOfUse, isOfUseToo, playerOf } from "@/game/buildings/forPlayer";
import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { giftInWords } from "@/game/giftWords";
import { yieldsIn } from "@/game/helpsWith";
import { load } from "@/game/load";
import { plainText } from "@/game/plainText";
import type { WorkedOut } from "@/game/plan/plan";
import { firstPriceInWords } from "@/game/price";
import { findBuilding } from "@/game/technologies/openedBuildings";
import { kindsOfUnlock } from "@/game/technologies/words";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";
import { toCsv, type CsvValue } from "@/parts/csv";
import { openedBy, type PlanList } from "./planLists";
import { knownColumn } from "./taken";

/*
 * The lists of a plan as files. Players have sheets that read them, so their names, headings and kinds of value stay as they
 * are, and what is new gets a column at the end.
 */

/** What the list needs is loaded already, or on the way. */
export async function fileOf(list: PlanList, plan: WorkedOut, faction: MajorFaction | undefined): Promise<{ name: string; text: string }> {
  return { name: fileNameOf(list, plan.faction), text: toCsv(await rowsOf(list, plan, faction)) };
}

/** The rows of a list, the headings first. */
async function rowsOf(list: PlanList, plan: WorkedOut, faction: MajorFaction | undefined): Promise<CsvValue[][]> {
  switch (list) {
    case "order":
      return [["Name", "Era", "Type", "Unlocks", "Description", "Place", "Price", "Sum", ...knownColumn(plan).title], ...orderRows(plan)];
    case "improvements":
      return [["Era", "Name", "Description Lines", "Unique", "Cost"], ...(await buildingRows(list, plan, faction))];
    case "districts":
      return [["Era", "Name", "Description Lines"], ...(await buildingRows(list, plan, faction)).map((row) => row.slice(0, 3))];
    case "units":
      return [
        ["Era", "Name", "Class", "Tier", "Health", "Defense", "Damage", "Movement", "Upkeep", "Lowest Damage"],
        ...(await unitRows(plan)),
      ];
  }
}

const inOneCell = (parts: string[]) => parts.join("; ");

const orderRows = (plan: WorkedOut): CsvValue[][] =>
  plan.steps.map((step) => {
    const { planned, technology, place, price, sum } = step;
    return [
      planned.name,
      technology?.era,
      technology?.field,
      technology && inOneCell(unlocksOf(technology)),
      technology && inOneCell([...technology.effects.map(plainText), ...technology.gives.map(giftInOneLine)]),
      place,
      price,
      place && sum,
      ...knownColumn(plan).cell(step),
    ];
  });

/** "Build Works, Bridge", "Landscaping: Build Dam". */
const unlocksOf = ({ unlocks }: Technology) =>
  kindsOfUnlock.flatMap(({ title, colon = "", isOne }) => {
    const names = unlocks.filter(isOne).map(({ thing, name }) => thing?.name ?? name);
    return names.length > 0 ? `${title}${colon} ${names.join(", ")}` : [];
  });

const giftInOneLine = (gift: Technology["gives"][number]) => Object.values(giftInWords(gift)).join(" ");

/** One word, as these files have always had it. */
const oncePer: Record<NonNullable<Building["limit"]>, string> = {
  onePerCity: "City",
  onePerEmpire: "Empire",
  onePerSettlement: "City or camp",
  onePerTerritory: "Territory",
  onePerWorld: "World",
};

async function buildingRows(list: "improvements" | "districts", plan: WorkedOut, faction?: MajorFaction): Promise<CsvValue[][]> {
  const cities = await load<CitiesAnswer>("/cities");
  const player = playerOf(faction, cities.districts);
  return openedBy(plan, list).map(({ thing, technology }) => {
    const { building, district } = findBuilding(thing.key, cities);
    if (!building) return [technology.era, thing.name];
    const lines = [
      ...building.effects.map((line) => {
        const isLost = !isOfUse(player, line.districts, yieldsIn(line));
        return `${plainText(line)}${isLost ? ` (of no use to the ${faction?.name})` : ""}`;
      }),
      ...building.givesUnits.map(({ unit, amount }) => `${amount} ${unit.name}, once`),
      ...(district?.adjacency.filter((line) => isOfUseToo(line, player)).map(plainText) ?? []),
    ];
    const price = inOneCell(building.costs.map(firstPriceInWords)).replaceAll("\u00a0", " ");
    return [technology.era, thing.name, inOneCell(lines), building.limit && oncePer[building.limit], price];
  });
}

/** "Tier I" for the furthest form that a faction begins with. The Necrophage begin with one before it, the Larva: "Tier 0". */
function tierOf({ tier, faction }: Unit, units: Unit[]): string {
  const fromTheStart = units.filter((one) => one.fromTheStart && one.faction?.key === faction?.key);
  const first = Math.max(0, ...fromTheStart.map((one) => one.tier));
  return `Tier ${["0", "I", "II", "III", "IV", "V"][Math.max(0, tier - first + 1)]}`;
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
      unit && tierOf(unit, units),
      combat?.health,
      combat?.defense,
      combat?.damageMax,
      combat?.movement,
      unit?.upkeep ?? undefined,
      combat?.damageMin,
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

function fileNameOf(list: PlanList, faction: { name: string }): string {
  const word = wordsInFiles[faction.name] ?? faction.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `endless-workshop-${word}-${list === "order" ? "techs" : list}`;
}
