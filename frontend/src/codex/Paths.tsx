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
import { mapOf, type GameMap } from "./gameMap";
import { ordinal, turnsInWords, turnsOfTidefall } from "./winning";
import { YourMap } from "./YourMap";
import styles from "./Paths.module.css";

const and = new Intl.ListFormat("en-GB");

/** The paths themselves come first, and under them what holds for all of them. */
export function Paths({ winning }: { winning: WinningAnswer }) {
  const { params } = useAddress();
  const { paths, reckoning, turnsToHold } = winning;
  const byMap = paths.flatMap(({ conditions }) => conditions.filter(({ byMap }) => byMap?.rule));
  return (
    <section>
      {/* The title of the page stands directly above, and each path has its own name. */}
      <h2 id="paths" tabIndex={-1} className="heard">
        Paths
      </h2>
      {byMap.length > 0 && <YourMap />}
      <div className={styles.cards}>
        {paths.map((path) => (
          <Path key={path.ref.key} path={path} map={mapOf(params)} />
        ))}
      </div>
      <dl className={styles.facts}>
        <dt>Start</dt>
        <dd>{reckoning ? <Reckoning {...winning} reckoning={reckoning} /> : <NotKnown />}</dd>
        <dt>Victory</dt>
        <dd>
          Reach the goals of the path and hold them for {turnsToHold ? `${turnsToHold} turns` : <NotKnown />} at Normal speed.{" "}
          <PlaceLink id="speed">Other speeds</PlaceLink>
          <br />
          Plan for all goals: the game's texts disagree whether one is enough.
        </dd>
        <dt>Change of path</dt>
        <dd>
          Possible later, after a wait (length: <NotKnown />). The effects of a path last only while you follow it.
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

function Reckoning({ reckoning: { event, tidefall }, maps }: { reckoning: NonNullable<WinningAnswer["reckoning"]>; maps: WinningAnswer["maps"] }) {
  const turns = turnsOfTidefall(maps, tidefall);
  return (
    <>
      {event}: the event where you choose a path. It comes after the {ordinal(tidefall)} Tidefall:{" "}
      {turns ? `turn ${turnsInWords(turns)} at Normal speed, sometimes later` : <NotKnown />}.
    </>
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
      <p className="kicker">Effect</p>
      {gives.map(({ ref, effects, opens }) => (
        <div key={ref.key} className={styles.gives}>
          <ThingLink thing={ref} />
          <EffectLines effects={effects} />
          {opens.length > 0 && <Unlocks things={opens} />}
        </div>
      ))}
      <FromQuests traits={fromQuests} />
    </article>
  );
}

/** One line for each group of factions that can get the same quests. */
function FromQuests({ traits }: { traits: QuestTrait[] }) {
  const whose = [...new Set(traits.map(factionsOf))];
  return whose.map((who) => (
    <small key={who} className={styles.fromQuests}>
      Quests{who && ` of ${who}`} can add:{" "}
      {traits
        .filter((one) => factionsOf(one) === who)
        .map(({ trait, quest }, index) => (
          <Fragment key={trait.key}>
            {index > 0 && ", "}
            <ThingLink thing={trait} /> (<ThingLink thing={quest} />)
          </Fragment>
        ))}
    </small>
  ));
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
