import type { Gift } from "./technologyTypes";
import { ThingLink } from "./ThingLink";

/** "Gives Poison Salts", "Choose 1 of 4 Heroes". */
export function GiftName({ gift }: { gift: Gift }) {
  const { muted, words } = giftInWords(gift);
  return (
    <>
      <span className="muted">{muted}</span> {gift.thing ? <ThingLink thing={gift.thing} /> : words}
    </>
  );
}

function giftInWords({ thing, heroes, dust }: Gift): { muted: string; words: string } {
  if (heroes) {
    return { muted: "Choose", words: `1 of ${heroes.amount} Heroes, level ${heroes.fromLevel} to ${heroes.toLevel}` };
  }
  // An amount, or a rule such as "40 + 10 × Era".
  return { muted: "Gives", words: thing?.name ?? (/^\d+$/.test(dust ?? "") ? `${dust} Dust` : `(${dust}) Dust`) };
}
