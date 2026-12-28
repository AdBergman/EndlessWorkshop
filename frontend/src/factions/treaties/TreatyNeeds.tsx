import type { Treaty, TreatyCondition } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import { anyOf, theFactions } from "../words";
import { alsoIn, capital, conditionInWords, otherConditions, whoInWords } from "./words";
import styles from "./TreatyNeeds.module.css";

interface TreatyNeedsProps {
  treaty: Treaty;
  /** The conditions because of which the faction of the reader can never have it. */
  closed: TreatyCondition[];
}

/** What must hold before one can have a treaty, line by line. */
export function TreatyNeeds({ treaty, closed }: TreatyNeedsProps) {
  const { conditions, instead, eitherWay } = treaty;
  const isSaid = (condition: TreatyCondition) =>
    closed.includes(condition) || closed.some(({ factions }) => factions.length > 0 && keys(factions) === keys(condition.factions));
  const left = { eitherWay, conditions: conditions.filter((condition) => !isSaid(condition)) };
  const also = alsoIn(treaty);
  return (
    <div className={styles.needs}>
      {closed.length > 0 && (
        <p className={styles.never}>
          Never for you: <Reason condition={closed[0]} />
        </p>
      )}
      {whoInWords(left).map(({ words, shutsOut }) => (
        <p key={words} className={shutsOut ? styles.shutsOut : undefined}>
          {words}
        </p>
      ))}
      {otherConditions(left).map((condition) => (
        <p key={condition.text}>
          <Condition condition={condition} />
          {conditions.length === 1 && <Instead of={instead} />}
        </p>
      ))}
      {conditions.length > 1 && instead.length > 0 && (
        <p>
          Instead of all that
          <Instead of={instead} first=": " />
        </p>
      )}
      {also && <p className="muted">{also}</p>}
      {conditions.length === 0 && !also && <p className="muted">Nothing</p>}
    </div>
  );
}

const keys = (factions: { key: string }[]) => factions.map(({ key }) => key).join();

/** All who begin with it or can get it. */
const whoHas = ({ factions, givenBy }: TreatyCondition) => [
  ...new Map([...factions, ...givenBy.flatMap((giver) => giver.factions)].map((faction) => [faction.key, faction])).values(),
];

/** ", or an ally has called you to a war with that empire" */
function Instead({ of, first = ", or " }: { of: TreatyCondition[]; first?: string }) {
  return of.map((condition, index) => (
    <span key={condition.text}>
      {index === 0 ? first : ", or "}
      <Condition condition={condition} isGoingOn />
    </span>
  ));
}

function Reason({ condition }: { condition: TreatyCondition }) {
  const { thing, mustNot, factions } = condition;
  if (mustNot) return thing ? <>you have the trait <ThingLink thing={thing} /></> : <>its rule shuts out {theFactions(factions, anyOf)}</>;
  if (!thing) return <>only for {theFactions(factions)}</>;
  return (
    <>
      only {theFactions(whoHas(condition))} can have the trait <ThingLink thing={thing} />
    </>
  );
}

/** @param isGoingOn it stands inside a sentence */
function Condition({ condition, isGoingOn }: { condition: TreatyCondition; isGoingOn?: true }) {
  const { thing, mustNot, side, givenBy } = condition;
  const who = whoHas(condition);
  if (thing && !mustNot && who.length > 0) {
    return (
      <>
        {isGoingOn ? "the" : "The"} trait <ThingLink thing={thing} /> of {theFactions(who)}
        {givenBy.map(({ ref, era }, index) => (
          <span key={ref.key}>
            {index === 0 ? ", from " : " or "}
            {ref.kind === "quest" && "the quest "}
            <ThingLink thing={ref} />
            {era !== undefined && ` in Era\u00a0${era}`}
          </span>
        ))}
      </>
    );
  }
  if (thing && !mustNot && thing.kind === "technology" && side === "proposer") {
    return (
      <>
        <ThingLink thing={thing} /> researched
      </>
    );
  }
  if (thing && !mustNot && thing.kind === "treaty" && side === "both") {
    return (
      <>
        <ThingLink thing={thing} /> signed
      </>
    );
  }
  const words = conditionInWords(condition);
  const [before, ...after] = thing ? words.split(thing.name) : [words];
  return (
    <>
      {isGoingOn ? before : capital(before)}
      {thing && after.length > 0 && <ThingLink thing={thing} />}
      {after.join(thing?.name)}
    </>
  );
}
