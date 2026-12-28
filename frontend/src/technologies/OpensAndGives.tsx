import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { unitsOpenedBy } from "@/app/addresses";
import { isWasted } from "@/game/buildings/forPlayer";
import { GameText } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { yieldsIn } from "@/game/helpsWith";
import type { Technology, Unlock } from "@/game/technologyTypes";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction } from "@/game/types";
import { Dotted } from "./Dotted";
import { kindsOfUnlock, mostUnits, questInWords, specializing } from "./words";

interface OpensAndGivesProps {
  technology: Technology;
  /** Lines that are of no use to it are left out. */
  faction?: MajorFaction;
  /** Its parts that have been said already. */
  without?: unknown[];
}

/** What a technology does, one after the other: first what it opens, then its own lines, then what it hands over. */
export function OpensAndGives({ technology, faction, without = [] }: OpensAndGivesProps) {
  const isLeft = (part: unknown) => !without.includes(part);
  const unlocks = technology.unlocks.filter(isLeft);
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
    ...technology.effects
      .filter((line) => isLeft(line) && !isWasted(yieldsIn(line), faction))
      .map((line) => <GameText text={line.text} />),
    ...technology.gives.filter(isLeft).map((gift) => <GiftName gift={gift} />),
  ];
  return <Dotted parts={parts} />;
}

function Names({ unlocks }: { unlocks: Unlock[] }) {
  return unlocks.map(({ thing, name }, index) => (
    <span key={index}>
      {index > 0 && ", "}
      {thing ? <ThingLink thing={thing} /> : name}
    </span>
  ));
}
