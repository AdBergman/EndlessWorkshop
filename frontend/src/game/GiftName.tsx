import { giftInWords } from "./giftWords";
import type { Gift } from "./technologyTypes";
import { ThingLink } from "./ThingLink";

interface GiftNameProps {
  gift: Gift;
  /** Its column is called "Gives" already. */
  withoutGives?: boolean;
}

/** "Gives Poison Salts", "Choose 1 of 4 Heroes". */
export function GiftName({ gift, withoutGives }: GiftNameProps) {
  const { muted, words } = giftInWords(gift);
  return (
    <>
      {!(withoutGives && muted === "Gives") && <span className="muted">{muted}</span>} {gift.thing ? <ThingLink thing={gift.thing} /> : words}
    </>
  );
}
