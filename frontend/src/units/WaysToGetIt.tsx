import type { ReactNode } from "react";
import { forWhom, useFactions } from "@/game/forWhom";
import { OpenedList } from "@/game/Opened";
import { answerInWords, sourcesOf, wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, Source } from "@/game/types";
import type { PathUnit } from "@/game/units/paths";
import type { Unit } from "@/game/unitTypes";

/** One that comes this way joins at once, and the way does not open recruiting. */
const joins: Source["way"][] = ["event", "quest"];

const shownAtOnce = 3;

interface WaysToGetItProps {
  unit: PathUnit;
  /** The unit that it comes out of. */
  before?: ReactNode;
  /** What stands behind each way, such as how many others come from it. */
  sharing: (from: Ref) => ReactNode;
}

/** Each is enough by itself, so there is an "or" between them. The surest stands first. */
export function WaysToGetIt({ unit, before, sharing }: WaysToGetItProps) {
  const sources = sourcesOf(unit);
  const line = (source: Source, index: number) => (
    <li key={index}>
      {index > 0 && "or "}
      <Way source={source} unit={unit} before={before} isFirst={index === 0} />
      {source.from && <> {sharing(source.from)}</>}
    </li>
  );
  const others = sources.length - shownAtOnce;
  return (
    <>
      <OpenedList>{sources.slice(0, shownAtOnce).map(line)}</OpenedList>
      {others > 0 && (
        <details>
          <summary>
            or {others} more way{others > 1 && "s"}
          </summary>
          <OpenedList>{sources.slice(shownAtOnce).map((source, index) => line(source, index + shownAtOnce))}</OpenedList>
        </details>
      )}
    </>
  );
}

interface WayProps extends Pick<WaysToGetItProps, "unit" | "before"> {
  source: Source;
  isFirst: boolean;
}

/** "Recruit it from Era 2 (Era effect Bowstring)", "one joins you: quest The Missing Youth, if you choose Trust". */
function Way({ source, unit, before, isFirst }: WayProps) {
  const factions = useFactions([source]);
  const begin = (words: string) => (isFirst ? words[0].toUpperCase() + words.slice(1) : words);
  const isForOthers = source.onlyFor.some((other) => other.key !== unit.faction?.key);
  const details = [answerInWords(source), isForOthers && forWhom(source.onlyFor, factions), source.sometimes && "in some versions of the quest"];
  const more = details.filter(Boolean).map((words) => `, ${words}`);
  if (source.opens === "build" || source.opens === "evolution") {
    return (
      <>
        {source.opens === "build" ? begin("recruit it") : <>{begin("upgrade")} the {before}</>}
        {source.era && <> from Era&nbsp;{source.era}</>} (<Giver source={source} />
        {more})
      </>
    );
  }
  if (source.way === "startingArmy") {
    return (
      <>
        {begin("it is in your first Army")} (<Giver source={{ ...source, way: "trait" }} />)
      </>
    );
  }
  const joinsAtOnce = joins.includes(source.way);
  // The file does not name every trait and event.
  if (!source.from && !source.name) {
    const nameless = `${/^[AEI]/.test(wayOf(source)) ? "an" : "a"} ${inASentence(source)}`;
    return <>{[begin(`${joinsAtOnce ? "one joins you in" : "from"} ${nameless}`), more]}</>;
  }
  return (
    <>
      {begin(joinsAtOnce ? "one joins you: " : "from the ")}
      <Giver source={source} />
      {more}
    </>
  );
}

/** "Era effect Bowstring", "Strength of Our Zeal, step 2". */
export function Giver({ source }: { source: Source }) {
  const { way, from, name, step } = source;
  return (
    <>
      {way !== "gauge" && inASentence(source)}
      {from ? <> <ThingLink thing={from} /></> : name && (way === "gauge" ? name : ` ${name}`)}
      {step && `, step ${step}`}
    </>
  );
}

/** "technology", but "Era effect": what is a word of the game keeps its capital letter. */
const inASentence = (source: Source) => (/^(Era|Hero|Population)/.test(wayOf(source)) ? wayOf(source) : wayOf(source).toLowerCase());

/** The technology or the step of a gauge that a form cannot be had without. */
export function Condition({ of }: { of: Unit }) {
  const source = of.sources.find(({ opens }) => opens === "evolution");
  return source ? <> (<Giver source={source} />)</> : null;
}
