import { amountIn, countIn, indexIn, numberIn, wordIn, type Values } from "./values";

/** A City at the end of the game. Null: the file does not say. */
export interface City {
  /** Its place in the file, because two can have one name. */
  id: string;
  empire: number;
  name: string | null;
  isCapital: boolean;
  isBesieged: boolean;
  isMutinous: boolean;
  population: number | null;
  /** The most that can live there. */
  room: number | null;
  industry: number | null;
  /** 1 is 100%. */
  approval: number | null;
  /** "Jubilant", in the language of the player's game. */
  approvalName: string | null;
  districts: number | null;
  territories: number | null;
  fortification: number | null;
  fortificationLevel: number | null;
  militia: number | null;
  food: number | null;
  foodNeeded: number | null;
  /** 1 is 100%. */
  foodGain: number | null;
  /** In so many turns. */
  growsIn: number | "never" | null;
  /** Who comes next: "Blackhammer", in the language of the player's game. */
  growsBy: string | null;
  /** In the language of the player's game. The file has no key for it. */
  builds: string | null;
  fromCapital: number | null;
}

/** For a City that does not grow, the file says 2147483.75 turns. No game lasts a hundredth of that. */
const tooManyTurns = 20_000;

export function cityIn(values: Values, index: number): City | undefined {
  const empire = indexIn(values.empireIndex);
  if (empire === null) return undefined;
  const growsIn = amountIn(values.turnBeforeGrowth);
  // The newer mod lists the militia of each Territory. An empty list means that it could not read any, and then it writes 0 as their number.
  const couldNotCount = Array.isArray(values.territoryDefense) && values.territoryDefense.length === 0;
  return {
    id: `${index}`,
    empire,
    name: wordIn(values.name),
    isCapital: values.isCapital === true,
    isBesieged: values.isBesieged === true,
    isMutinous: values.isMutinous === true,
    population: countIn(values.population),
    room: countIn(values.maxPopulation),
    industry: numberIn(values.productionNet),
    approval: numberIn(values.approvalNetInPercent),
    approvalName: wordIn(values.settlementApprovalDisplayName),
    districts: countIn(values.extensionDistrictsCount),
    territories: countIn(values.territoryCount),
    fortification: numberIn(values.fortification),
    fortificationLevel: countIn(values.mainTerritoryFortificationLevel),
    militia: couldNotCount ? null : countIn(values.numberOfPresentMilitiaUnits),
    food: numberIn(values.foodStock),
    foodNeeded: numberIn(values.maxFoodStock),
    foodGain: numberIn(values.foodGainInPercent),
    growsIn: growsIn !== null && growsIn > tooManyTurns ? "never" : growsIn,
    growsBy: wordIn(values.growingPopulationName),
    builds: wordIn(values.currentConstructibleDisplayName),
    fromCapital: countIn(values.distanceWithCapital),
  };
}
