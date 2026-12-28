import { PlaceLink } from "@/app/PlaceLink";
import { useAddress } from "@/app/useAddress";
import { EffectLines, GameText, RightLine } from "@/game/GameText";
import { Names } from "@/game/Names";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine, Ref } from "@/game/types";
import type { VictoryPath, WinningAnswer } from "@/game/winningTypes";
import { Condition } from "./Condition";
import { Heading } from "./Heading";
import { mapOf, type GameMap } from "./gameMap";
import { capital, inWords, ordinal, turnsInWords, turnsOfTidefall } from "./winning";
import { YourMap } from "./YourMap";
import styles from "./Paths.module.css";

export function Paths({ winning }: { winning: WinningAnswer }) {
  const { params } = useAddress();
  const { paths, reckoning, turnsToHold } = winning;
  const byMap = paths.flatMap(({ conditions }) => conditions.filter(({ byMap }) => byMap?.rule));
  return (
    <section>
      <Heading id="paths">
        {capital(inWords(paths.length))} paths{reckoning && `, from ${reckoning.event.name.replace(/^The /, "the ")} on`}
      </Heading>
      <dl className={styles.facts}>
        <dt>When</dt>
        <dd>{reckoning ? <Reckoning {...winning} reckoning={reckoning} /> : <NotKnown />}</dd>
        <dt>To win</dt>
        <dd>
          Do what the path asks for, and hold it for {turnsToHold ? `${turnsToHold} turns` : <NotKnown />} at Normal speed.{" "}
          <PlaceLink id="speed">Other speeds</PlaceLink>
        </dd>
        <dt>Another path</dt>
        <dd>
          You can change your path later, after a wait (how long: <NotKnown />). What it gives lasts only while you follow it.
        </dd>
        {reckoning && (
          <>
            <dt>Other empires</dt>
            <dd>
              <InOneLine lines={reckoning.onYourPath} /> with those on your path, <InOneLine lines={reckoning.onAnother} /> with the others.
            </dd>
          </>
        )}
      </dl>
      {byMap.length > 0 && <YourMap goals={byMap.map(({ ref }) => ref.name)} />}
      <div className={styles.cards}>
        {paths.map((path) => (
          <Path key={path.ref.key} path={path} map={mapOf(params)} />
        ))}
      </div>
    </section>
  );
}

function Reckoning({ reckoning: { event, tidefall }, maps }: { reckoning: NonNullable<WinningAnswer["reckoning"]>; maps: WinningAnswer["maps"] }) {
  const turns = turnsOfTidefall(maps, tidefall);
  return (
    <>
      The event <ThingLink thing={event} /> asks you to choose. It comes after the {ordinal(tidefall)} Tidefall:{" "}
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

function Path({ path: { ref, text, conditions, gives }, map }: { path: VictoryPath; map: GameMap }) {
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
      <p className="kicker">The path asks for:</p>
      <small>The game's texts disagree whether one is enough. Plan for both.</small>
      {conditions.map((condition) => (
        <Condition key={condition.ref.key} condition={condition} map={map} />
      ))}
      <p className="kicker">The path gives</p>
      {gives.map(({ ref, effects, opens }) => (
        <div key={ref.key} className={styles.gives}>
          <ThingLink thing={ref} />
          <EffectLines effects={effects} />
          {opens.length > 0 && <Opens things={opens} />}
        </div>
      ))}
    </article>
  );
}

const kinds: Partial<Record<Ref["kind"], string>> = { district: "District", unit: "Unit" };

const Opens = ({ things }: { things: Ref[] }) => (
  <p>
    Opens the {kinds[things[0].kind]} <Names things={things} />
  </p>
);
