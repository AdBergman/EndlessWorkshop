import { giftInWords } from "./giftWords";
import { oneOf } from "./kinds";
import type { Gift } from "./technologyTypes";
import { ThingLink } from "./ThingLink";
import type { ListKind } from "./types";

/** "Gives Poison Salts equipment", "Choose 1 of 4 Heroes". The name of a thing alone does not say what it is. */
export function GiftName({ gift }: { gift: Gift }) {
  const { muted, words } = giftInWords(gift);
  return (
    <>
      <span className="muted">{muted}</span>{" "}
      {gift.thing ? (
        <>
          <ThingLink thing={gift.thing} /> <small className="muted">{oneOf(gift.thing.kind as ListKind).toLowerCase()}</small>
        </>
      ) : (
        words
      )}
    </>
  );
}
