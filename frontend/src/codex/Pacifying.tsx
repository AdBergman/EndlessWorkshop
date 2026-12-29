import { Fragment } from "react";
import { Link } from "react-router-dom";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import type { Condition } from "@/game/winningTypes";
import { ForSome } from "./ForSome";

type Ways = NonNullable<Condition["pacifying"]>;

const keysOf = (factions: Ref[]) => factions.map(({ key }) => key).join();

/** How to win Villages over, and which factions find that harder or easier than others. */
export function Pacifying({ cannotParley, cannotBribe, rebuilding, cheaper }: Ways) {
  const helped = new Map(cheaper.flatMap(({ change }) => change.onlyFor.map((faction) => [faction.key, faction])));
  const factions = [...cannotParley, ...cannotBribe, ...helped.values()];
  return (
    <>
      {rebuilding && <p>Every faction can destroy a Village and rebuild it, which pacifies it too.</p>}
      <p>
        <Link to="/factions?view=minor">All ways to pacify a Village</Link>
      </p>
      {factions.length > 0 && (
        <ForSome title="Faction exceptions" factions={factions}>
          {keysOf(cannotParley) === keysOf(cannotBribe) ? (
            <Cannot factions={cannotParley} what="Parley or Bribe" />
          ) : (
            <>
              <Cannot factions={cannotParley} what="Parley" />
              <Cannot factions={cannotBribe} what="Bribe" />
            </>
          )}
          {[...helped.values()].map((faction) => (
            <Helped key={faction.key} faction={faction} cheaper={cheaper} />
          ))}
        </ForSome>
      )}
    </>
  );
}

/** What makes it cheaper for one of them. */
const Helped = ({ faction, cheaper }: { faction: Ref; cheaper: Ways["cheaper"] }) => (
  <p>
    <ThingLink thing={faction} />:{" "}
    {cheaper
      .filter(({ change }) => change.onlyFor.some(({ key }) => key === faction.key))
      .map(({ way, change: { times, by, quest } }, index) => (
        <Fragment key={way + by.key}>
          {index > 0 && <br />}
          {way === "bribe" ? "Bribe" : "rebuild"} {times === 0 ? "for free" : `for ${Math.round(100 * (1 - times))}% less`} with{" "}
          <ThingLink thing={by} />
          {quest && (
            <>
              {" "}
              from the Quest <ThingLink thing={quest} />
            </>
          )}
        </Fragment>
      ))}
  </p>
);

const Cannot = ({ factions, what }: { factions: Ref[]; what: string }) =>
  factions.length > 0 && (
    <p>
      <Names things={factions} /> cannot {what}
    </p>
  );
