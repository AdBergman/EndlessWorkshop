import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { unitsOpenedBy } from "@/app/addresses";
import { GameText } from "@/game/GameText";
import type { Gift, Technology, Unlock } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import { giftInWords, kindsOfUnlock, mostUnits, questInWords, specializing } from "./words";

/** What a technology does, one after the other: first what it opens, then its own lines, then what it hands over. */
export function OpensAndGives({ technology }: { technology: Technology }) {
  const { unlocks, effects, gives } = technology;
  const quest = questInWords(technology);
  const parts: ReactNode[] = [
    quest && <span className="muted">{quest}</span>,
    ...kindsOfUnlock.map(({ title, colon = "", isOne }) => {
      const some = unlocks.filter(isOne);
      if (some.length === 0) return null;
      return (
        <>
          <span className="muted">
            {title}
            {colon}
          </span>{" "}
          {title === specializing && some.length > mostUnits ? (
            <Link to={unitsOpenedBy(technology.ref)}>{some.length} units</Link>
          ) : (
            <Names unlocks={some} />
          )}
        </>
      );
    }),
    ...effects.map((line) => <GameText text={line.text} />),
    ...gives.map((gift) => <GiftName gift={gift} />),
  ];
  return (
    <>
      {parts.filter(Boolean).map((part, index) => (
        <span key={index}>
          {index > 0 && <span className="muted"> · </span>}
          {part}
        </span>
      ))}
    </>
  );
}

function Names({ unlocks }: { unlocks: Unlock[] }) {
  return unlocks.map(({ thing, name }, index) => (
    <span key={index}>
      {index > 0 && ", "}
      {thing ? <ThingLink thing={thing} /> : name}
    </span>
  ));
}

/** "Gives Poison Salts", "Choose 1 of 4 Heroes". */
export function GiftName({ gift }: { gift: Gift }) {
  const { muted, words } = giftInWords(gift);
  return (
    <>
      <span className="muted">{muted}</span> {gift.thing ? <ThingLink thing={gift.thing} /> : words}
    </>
  );
}
