import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { Condition as PathCondition } from "@/game/winningTypes";
import type { GameMap } from "./gameMap";
import { amountOnMap } from "./winning";
import styles from "./Paths.module.css";

/** One thing that a path asks for, and what a player needs to know to plan for it. */
export function Condition({ condition, map }: { condition: PathCondition; map: GameMap }) {
  const { ref, text, byMap, technologies, monument, pacifying } = condition;
  return (
    <section className={styles.condition}>
      <h4 id={`condition-${ref.key}`} tabIndex={-1}>
        {ref.name}
      </h4>
      <p className={styles.goal}>
        {text ? <GameText text={text} /> : <NotKnown />}
        {byMap && (
          <>
            {" "}
            {byMap.rule ? <output>about {amountOnMap(byMap.rule, map)}</output> : <NotKnown />} <GameText text={byMap.unit} />
          </>
        )}
      </p>
      {byMap && !byMap.rule && <small>The number depends on the map and on the number of empires.</small>}
      {technologies.length > 0 && (
        <small>
          These count: <Names things={technologies} />
        </small>
      )}
      {monument && <Price {...monument} />}
      {pacifying && <CannotPacify {...pacifying} />}
    </section>
  );
}

function Price({ count, price }: NonNullable<PathCondition["monument"]>) {
  return (
    <small>
      Price of all {count}:{" "}
      {price ? (
        <>
          {price.map(({ amount, currency }, index) => (
            <span key={currency.key}>
              {index > 0 && ", "}
              <span className={styles.amount}>
                {amount.toLocaleString("en")} <ThingLink thing={currency} />
              </span>
            </span>
          ))}{" "}
          at Normal speed, before anything makes it cheaper or dearer
        </>
      ) : (
        <NotKnown />
      )}
    </small>
  );
}

function CannotPacify({ cannotParley, cannotBribe }: NonNullable<PathCondition["pacifying"]>) {
  const keysOf = (factions: typeof cannotParley) => factions.map(({ key }) => key).join();
  if (keysOf(cannotParley) === keysOf(cannotBribe)) return <Cannot factions={cannotParley} what="Parley or Bribe" />;
  return (
    <>
      <Cannot factions={cannotParley} what="Parley" />
      <Cannot factions={cannotBribe} what="Bribe" />
    </>
  );
}

const Cannot = ({ factions, what }: { factions: PathCondition["technologies"]; what: string }) =>
  factions.length > 0 && (
    <small>
      <Names things={factions} /> cannot {what}
    </small>
  );
