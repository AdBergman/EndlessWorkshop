import { numberInWords, turns } from "@/game/words";
import type { City } from "./city";

/* In words what the report says of a City. Undefined: it does not say. */

export const statesOf = ({ isCapital, isBesieged, isMutinous }: City) =>
  [isCapital && "Capital", isBesieged && "Besieged", isMutinous && "Mutinous"].filter((state) => state !== false);

const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
export const percentInWords = (part: number | null) => (part === null ? undefined : percent.format(part));

const ofMost = (amount: number | null, most: number | null) =>
  amount === null ? undefined : [numberInWords(amount), most !== null && `of ${numberInWords(most)}`].filter(Boolean).join(" ");

/** "69 of 102". */
export const ofRoom = ({ population, room }: City) => ofMost(population, room);
export const foodInWords = ({ food, foodNeeded }: City) => ofMost(food, foodNeeded);

/** "Jubilant 100%". */
export const approvalInWords = ({ approval, approvalName }: City) =>
  [approvalName, percentInWords(approval)].filter(Boolean).join(" ") || undefined;

/** "+1 Necrophage in 1 turn", and without who it is "+1 in 1 turn". */
export function growthInWords({ growsIn, growsBy }: City, isShort = false): string | undefined {
  if (growsIn === null) return undefined;
  return growsIn === "never" ? "Does not grow" : `+1 ${isShort ? "" : `${growsBy ?? "Population"} `}in ${turns(Math.ceil(growsIn))}`;
}

/** "5,450 · level 4". */
export function fortificationInWords({ fortification, fortificationLevel }: City): string | undefined {
  if (fortification === null) return undefined;
  return [numberInWords(fortification), fortificationLevel !== null && `level ${fortificationLevel}`].filter(Boolean).join(" · ");
}
