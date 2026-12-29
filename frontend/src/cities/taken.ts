import { isTakenAway, type Player } from "@/game/buildings/forPlayer";
import { plainText } from "@/game/plainText";
import { amountInWords } from "@/game/price";
import { sourceInWords } from "@/game/sources";
import type { CsvValue } from "@/parts/csv";
import { eraOf, sourcesFor, traitsFor, type Dated } from "./cityList";
import type { Row } from "./columns";
import { limitSaid } from "./words";

/**
 * The rows of a table as a spreadsheet wants them: one value in each cell, and the keys of the game. What a single faction has in the place
 * of a building has a row of its own.
 */
export const takenRows = (rows: Row[], title: string, { faction }: Player): CsvValue[][] => [
  ["Key", title, "Faction", title === "District" ? "Base yield" : "Effect", "Adjacency", "Numbers", "Price", "Unlocked by", "Era", "Limit"],
  ...rows.flatMap(({ entry, booster }) => {
    if (booster) return [[booster.ref.key, booster.ref.name, undefined, booster.booster.map(plainText).join("; ")]];
    const all: Dated[] = [entry!, ...entry!.versions.map((building) => ({ building }))];
    return all.map(({ building, district }) => {
      const { ref, onlyFor, effects, yields, costs } = building;
      const gives = [...effects.filter((line) => !isTakenAway(line, faction)), ...((district && traitsFor(district, faction)?.lines) ?? [])];
      return [
        ...[ref.key, ref.name, onlyFor.map(({ name }) => name).join("; "), gives.map(plainText).join("; ")],
        district?.adjacency.map(plainText).join("; "),
        yields.map(({ amount, of, when }) => [amount, of, when].filter((part) => part !== undefined).join(" ")).join("; "),
        costs.map((cost) => `${amountInWords(cost)} ${cost.currency.name}`).join("; "),
        [...new Set(sourcesFor(building, faction).map(sourceInWords))].join("; "),
        eraOf({ building, district }, faction),
        limitSaid(building),
      ];
    });
  }),
];
