import { Fragment } from "react";
import type { FactionAction, Gauge } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import { AllEffects } from "./Traits";
import { amountInWords, priceInWords, waitInWords } from "./words";
import styles from "./Gauge.module.css";

/** Steps that open something when enough of one thing is reached. */
export function GaugeSteps({ gauge: { text, unit, lost, steps }, actions }: { gauge: Gauge; actions: FactionAction[] }) {
  return (
    <>
      {text && (
        <p className={styles.lead}>
          <GameText text={text} />
        </p>
      )}
      <dl className={styles.steps}>
        {steps.map(({ number, at, opens, effects }) => (
          <div key={number}>
            <dt>
              <strong>{amountInWords(at)}</strong> {unit}
            </dt>
            <dd>
              {opens.length > 0 && (
                <p>
                  Opens{" "}
                  {opens.map((thing, index) => (
                    <Fragment key={thing.key}>
                      {index > 0 && ", "}
                      <ThingLink thing={thing} />
                      <Price action={actions.find(({ ref }) => ref.key === thing.key)} />
                    </Fragment>
                  ))}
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

function Price({ action }: { action: FactionAction | undefined }) {
  if (!action) return null;
  return <span className="muted"> ({[priceInWords(action).replace("Free", "free"), waitInWords(action)].filter(Boolean).join(", ")})</span>;
}
