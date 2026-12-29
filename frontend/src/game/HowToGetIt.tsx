import type { ReactNode } from "react";
import { forWhom, useFactions } from "./forWhom";
import { OpenedList } from "./Opened";
import { answerInWords, sourcesOf, wayOf } from "./sources";
import { ThingLink } from "./ThingLink";
import type { Ref, Source } from "./types";

interface FirstWaysProps {
  thing: { faction?: Ref; sources: Source[] };
  /** What else to say of a way, such as its price. */
  more?: (source: Source) => ReactNode;
}

/** Among the facts of a thing: the surest ways, and the others in a fold. */
export function FirstWays({ thing, more }: FirstWaysProps) {
  const sources = sourcesOf(thing);
  if (sources.length === 0) return null;
  const [first, others] = [sources.slice(0, 3), sources.slice(3)];
  return (
    <>
      <Ways sources={first} faction={thing.faction} more={more} />
      {others.length > 0 && (
        <details>
          <summary>
            {others.length} more way{others.length > 1 && "s"}
          </summary>
          <Ways sources={others} faction={thing.faction} more={more} />
        </details>
      )}
    </>
  );
}

interface WaysProps extends Pick<FirstWaysProps, "more"> {
  sources: Source[];
  faction?: Ref;
}

function Ways({ sources, faction, more }: WaysProps) {
  return (
    <OpenedList>
      {sources.map((source, index) => (
        <li key={index}>
          <SourceLine source={source} faction={faction} />
          {more?.(source)}
        </li>
      ))}
    </OpenedList>
  );
}

function SourceLine({ source, faction }: { source: Source; faction?: Ref }) {
  const factions = useFactions([source]);
  // That a unit of the Tahuks is for the Tahuks goes without saying.
  const isForOthers = source.onlyFor.some((other) => other.key !== faction?.key);
  const details = [
    answerInWords(source),
    source.step && `step ${source.step}`,
    source.era && `Era ${source.era}`,
    // That is what a technology does for a unit.
    source.way !== "technology" && source.opens === "build" && "lets you recruit it",
    source.way !== "technology" && source.opens === "evolution" && "lets you specialize into it",
    source.opens === "research" && "lets you research it",
    isForOthers && forWhom(source.onlyFor, factions),
    source.sometimes && "in some versions of the quest",
  ].filter(Boolean);
  const name = source.from ? <ThingLink thing={source.from} /> : source.name;
  return (
    <>
      <span className="muted">
        {wayOf(source)}
        {name && ": "}
      </span>
      {name}
      {details.length > 0 && <span className="muted">, {details.join(", ")}</span>}
    </>
  );
}
