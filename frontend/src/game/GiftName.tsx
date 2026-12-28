import { giftInWords } from "./giftWords";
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
