import { Fragment } from "react";
import { PlaceLink } from "@/app/PlaceLink";
import { useAddress } from "@/app/useAddress";
import { EffectLines, GameText, RightLine } from "@/game/GameText";
import { Names } from "@/game/Names";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine, Ref } from "@/game/types";
import type { QuestTrait, VictoryPath, WinningAnswer } from "@/game/winningTypes";
import { Condition } from "./Condition";
import { ForSome } from "./ForSome";
import { mapOf, type GameMap } from "./gameMap";
import { capital, inWords, ordinal, turnsInWords, turnsOfTidefall } from "./winning";
import { YourMap } from "./YourMap";
import styles from "./Paths.module.css";

const and = new Intl.ListFormat("en-GB");

/** First how one wins at all, then the paths, and under them what holds for all of them. */
export function Paths({ winning }: { winning: WinningAnswer }) {
  const { params } = useAddress();
  const { paths, reckoning, maps } = winning;
  const byMap = paths.flatMap(({ conditions }) => conditions.filter(({ byMap }) => byMap?.rule));
  const turns = reckoning && turnsOfTidefall(maps, reckoning.tidefall);
  return (
    <section>
      {/* The title of the page stands directly above, and each path has its own name. */}
      <h2 id="paths" tabIndex={-1} className="heard">
        Paths
      </h2>
      <InShort winning={winning} />
      {byMap.length > 0 && <YourMap />}
      <div className={styles.cards}>
        {paths.map((path) => (
          <Path key={path.ref.key} path={path} map={mapOf(params)} />
        ))}
      </div>
      <dl className={styles.facts}>
        <dt>Start</dt>
        <dd>{turns ? `Turn ${turnsInWords(turns)} at Normal speed, sometimes later.` : <NotKnown />}</dd>
        <dt>Change of path</dt>
        <dd>
          Possible after a wait (length: <NotKnown />).
        </dd>
        {reckoning && (
          <>
            <dt>Other empires</dt>
            <dd>
              <InOneLine lines={reckoning.onYourPath} /> with those on your path, <InOneLine lines={reckoning.onAnother} /> with the others.
            </dd>
          </>
        )}
        {byMap.length > 0 && (
          <>
            <dt>{and.format(byMap.map(({ ref }) => ref.name))}</dt>
            <dd>
              An estimate for your map: the rounding, and whether Territories under water count, are not known. The Victory screen of your game
              has the exact number.
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}

/** Every way to win in one sentence, and what one does on a path. */
function InShort({ winning: { paths, otherWays, reckoning, turnsToHold } }: { winning: WinningAnswer }) {
  const areTwo = paths.every(({ conditions }) => conditions.length === 2);
  return (
    <div className={styles.short}>
      <p>
        {capital(inWords(paths.length + otherWays.length))} ways to win: one of {inWords(paths.length)} paths (
        {paths.map(({ ref }) => ref.name).join(", ")})
        {otherWays.map(({ key, name, atTheLastTurn }, index) => (
          <Fragment key={key}>
            {index === otherWays.length - 1 ? " or " : ", "}
            <PlaceLink id={`condition-${key}`}>{name.replace(/ Victory$/, "")}</PlaceLink>{" "}
            {atTheLastTurn ? "(the highest at the last turn)" : "(be the last empire)"}
          </Fragment>
        ))}
        .
      </p>
      <p>
        You choose a path {reckoning && `in the event ${reckoning.event}, after the ${ordinal(reckoning.tidefall)} Tidefall, `}and can change
        it later. Reach {areTwo ? "both" : "all"} goals and hold them for {turnsToHold ? `${turnsToHold} turns` : <NotKnown />} at Normal
        speed. <PlaceLink id="speed">Other speeds</PlaceLink>
      </p>
      <p className="muted">The game's own Victory screen says both: that you need all goals, and that one is enough. Plan for {areTwo ? "both" : "all"}.</p>
    </div>
  );
}

const InOneLine = ({ lines }: { lines: EffectLine[] }) =>
  lines.map((line, index) => (
    <span key={index}>
      {index > 0 && ", "}
      <RightLine line={line} />
    </span>
  ));

function Path({ path: { ref, text, conditions, gives, fromQuests }, map }: { path: VictoryPath; map: GameMap }) {
  return (
    <article className={styles.card}>
      <h3 id={`path-${ref.key}`} tabIndex={-1}>
        {ref.name}
      </h3>
      {text && (
        <p className={styles.motto}>
          <GameText text={text} />
        </p>
      )}
      <p className="kicker">Goals</p>
      {conditions.map((condition) => (
        <Condition key={condition.ref.key} condition={condition} map={map} />
      ))}
      <p className="kicker">While you follow this path</p>
      {gives.map(({ ref, effects, opens }) => (
        <div key={ref.key} className={styles.gives}>
          <ThingLink thing={ref} />
          <EffectLines effects={effects} />
          {opens.length > 0 && <Unlocks things={opens} />}
        </div>
      ))}
      {fromQuests.length > 0 && <FromQuests traits={fromQuests} />}
    </article>
  );
}

/** One line for each group of factions that can get the same quests. */
function FromQuests({ traits }: { traits: QuestTrait[] }) {
  const whose = [...new Set(traits.map(factionsOf))];
  return (
    <ForSome title="Traits from quests" factions={traits.flatMap(({ factions }) => factions ?? [])}>
      {whose.map((who) => (
        <p key={who}>
          Quests{who && ` of ${who}`} can add:{" "}
          {traits
            .filter((one) => factionsOf(one) === who)
            .map(({ trait, quest }, index) => (
              <Fragment key={trait.key}>
                {index > 0 && ", "}
                <ThingLink thing={trait} /> (<ThingLink thing={quest} />)
              </Fragment>
            ))}
        </p>
      ))}
    </ForSome>
  );
}

/** "the Order of Zelevas and custom factions". Empty: whoever plays. */
const factionsOf = ({ factions, customFaction }: QuestTrait) =>
  factions ? and.format([...factions.map(({ name }) => `the ${name}`), ...(customFaction ? ["custom factions"] : [])]) : "";

const kinds: Partial<Record<Ref["kind"], string>> = { district: "District", unit: "Unit" };

const Unlocks = ({ things }: { things: Ref[] }) => (
  <p>
    Unlocks the {kinds[things[0].kind]} <Names things={things} />
  </p>
);
