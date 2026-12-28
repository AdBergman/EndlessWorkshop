import type { ReactNode } from "react";
import { InspectorList, InspectorSection } from "@/parts/Inspector";
import { forWhom, useFactions } from "./forWhom";
import { answerInWords, sourcesOf, wayOf } from "./sources";
import { ThingLink } from "./ThingLink";
import type { Ref, Source } from "./types";

interface HowToGetItProps {
  title?: string;
  thing: { faction?: Ref; sources: Source[] };
  /** What stands behind each way, such as how many others come from it. */
  sharing?: (from: Ref) => ReactNode;
  /** What else to say of a way, such as its price. */
  more?: (source: Source) => ReactNode;
}

/** The section of the inspector with every way to get a thing. */
export function HowToGetIt({ title = "How to get it", thing, sharing, more }: HowToGetItProps) {
  const sources = sourcesOf(thing);
  if (sources.length === 0) return null;
  return (
    <InspectorSection title={title}>
      <InspectorList>
        {sources.map((source, index) => (
          <li key={index}>
            <SourceLine source={source} faction={thing.faction} />
            {source.from && sharing?.(source.from)}
            {more?.(source)}
          </li>
        ))}
      </InspectorList>
    </InspectorSection>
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
    source.opens === "build" && "lets you recruit it",
    source.opens === "evolution" && "lets you specialize into it",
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
      {details.length > 0 && <span className="muted"> · {details.join(" · ")}</span>}
    </>
  );
}
