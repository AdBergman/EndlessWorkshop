import type { Gift } from "./technologyTypes";

const number = (value: number) => value.toLocaleString("en");

export function giftInWords({ thing, heroes, dust, byEra }: Gift): { muted: string; words: string } {
  if (heroes) {
    return { muted: "Choose", words: `1 of ${heroes.amount} Heroes, level ${heroes.fromLevel} to ${heroes.toLevel}` };
  }
  if (byEra) {
    const { from, values } = byEra;
    return { muted: "Gives", words: `Dust, Era ${from} to ${from + values.length - 1}: ${values.map(number).join(" / ")}` };
  }
  // An amount, or a rule such as "40 + 10 × Era".
  return { muted: "Gives", words: thing?.name ?? (/^\d+$/.test(dust ?? "") ? `${dust} Dust` : `(${dust}) Dust`) };
}
