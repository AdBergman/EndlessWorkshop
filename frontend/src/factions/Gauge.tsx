import { Fragment } from "react";
import { PlaceLink } from "@/app/PlaceLink";
import type { ExplainedRef, FactionAction, Gauge } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import { numberInWords, actionPrice, actionWait } from "@/game/words";
import { AllEffects } from "./Traits";
import styles from "./Gauge.module.css";

interface GaugeStepsProps {
  gauge: Gauge;
  actions: FactionAction[];
  words: ExplainedRef[];
}

/** Steps that open something when enough of one thing is reached. */
export function GaugeSteps({ gauge: { name, text, unit, lost, steps }, actions, words }: GaugeStepsProps) {
  // Where the numbers have no unit, the glossary says what is counted.
  const counted = unit === null ? words.find(({ ref }) => ref.name === name)?.text : undefined;
  return (
    <>
      {text && (
        <p className={styles.lead}>
          <GameText text={text} />
        </p>
      )}
      {counted && (
        <p className={styles.lead}>
          <GameText text={counted} />
        </p>
      )}
      <dl className={styles.steps}>
        {steps.map(({ number, at, opens, effects }) => (
          <div key={number}>
            <dt>
              <strong>{numberInWords(at)}</strong> {unit}
            </dt>
            <dd>
              {opens.length > 0 && (
                <p>
                  Opens{" "}
                  {opens.map((thing, index) => {
                    const action = actions.find(({ ref }) => ref.key === thing.key);
                    return (
                      <Fragment key={thing.key}>
                        {index > 0 && ", "}
                        {action ? <PlaceLink id="actions">{thing.name}</PlaceLink> : <ThingLink thing={thing} />}
                        {action && <Price action={action} />}
                      </Fragment>
                    );
                  })}
                </p>
              )}
              <AllEffects effects={effects} />
            </dd>
          </div>
        ))}
      </dl>
      {lost && (
        <p className={styles.lead}>
          A step can be lost again: <GameText text={lost} />
        </p>
      )}
    </>
  );
}

function Price({ action }: { action: FactionAction }) {
  return <span className="muted"> ({[actionPrice(action).replace("Free", "free"), actionWait(action)].filter(Boolean).join(", ")})</span>;
}
