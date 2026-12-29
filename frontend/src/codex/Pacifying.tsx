import { Fragment } from "react";
import { Link } from "react-router-dom";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import type { Condition } from "@/game/winningTypes";

type Ways = NonNullable<Condition["pacifying"]>;

const keysOf = (factions: Ref[]) => factions.map(({ key }) => key).join();

/** Which factions find it harder or easier than others to win Villages over. */
export function Pacifying({ cannotParley, cannotBribe, rebuilding, cheaper }: Ways) {
  const helped = new Map(cheaper.flatMap(({ change }) => change.onlyFor.map((faction) => [faction.key, faction])));
  return (
    <>
      {keysOf(cannotParley) === keysOf(cannotBribe) ? (
        <Cannot factions={cannotParley} what="Parley or Bribe" />
      ) : (
        <>
          <Cannot factions={cannotParley} what="Parley" />
          <Cannot factions={cannotBribe} what="Bribe" />
        </>
      )}
      {rebuilding && <small>Every faction can destroy a Village and rebuild it, which pacifies it too</small>}
      {[...helped.values()].map((faction) => (
        <small key={faction.key}>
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
        </small>
      ))}
      <small>
        <Link to="/factions?view=minor">All ways to pacify a Village</Link>
      </small>
    </>
  );
}

const Cannot = ({ factions, what }: { factions: Ref[]; what: string }) =>
  factions.length > 0 && (
    <small>
      <Names things={factions} /> cannot {what}
    </small>
  );
