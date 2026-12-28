import type { Gift } from "./technologyTypes";

export function giftInWords({ thing, heroes, dust }: Gift): { muted: string; words: string } {
  if (heroes) {
    return { muted: "Choose", words: `1 of ${heroes.amount} Heroes, level ${heroes.fromLevel} to ${heroes.toLevel}` };
  }
  // An amount, or a rule such as "40 + 10 × Era".
  return { muted: "Gives", words: thing?.name ?? (/^\d+$/.test(dust ?? "") ? `${dust} Dust` : `(${dust}) Dust`) };
}
