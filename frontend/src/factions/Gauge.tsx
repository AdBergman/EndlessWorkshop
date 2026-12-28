import type { ExplainedRef, FactionAction, Gauge } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { numberInWords } from "@/game/words";
import { WhatItCosts } from "./Actions";
import { Rows } from "./Rows";
import { AllEffects } from "./Traits";
import rows from "./rows.module.css";

interface GaugeStepsProps {
  gauge: Gauge;
  actions: FactionAction[];
  /** Where links to one of its actions lead. */
  place?: string;
  words: ExplainedRef[];
}

/** Steps that open something when enough of one thing is reached. An action stands at the step that opens it, with all that is to say of it. */
export function GaugeSteps({ gauge: { name, text, unit, lost, steps }, actions, place, words }: GaugeStepsProps) {
  // Where the numbers have no unit, the glossary says what is counted.
  const counted = unit === null ? words.find(({ ref }) => ref.name === name)?.text : undefined;
  const actionOf = ({ key }: { key: string }) => actions.find(({ ref }) => ref.key === key);
  return (
    <>
      {text && (
        <p className={rows.lead}>
          <GameText text={text} />
        </p>
      )}
      {counted && (
        <p className={rows.lead}>
          <GameText text={counted} />
        </p>
      )}
      <Rows
        id={place}
        rows={steps.map(({ at, opens, effects }) => {
          const others = opens.filter((thing) => !actionOf(thing));
          return {
            title: `${numberInWords(at)} ${unit ?? ""}`.trim(),
            content: (
              <>
                {opens.map((thing) => {
                  const action = actionOf(thing);
                  return (
                    action && (
                      <div key={thing.key}>
                        <h4>{thing.name}</h4>
                        <WhatItCosts action={action} />
                      </div>
                    )
                  );
                })}
                {others.length > 0 && (
                  <p>
                    Opens <Names things={others} />
                  </p>
                )}
                <AllEffects effects={effects} />
              </>
            ),
          };
        })}
      />
      {lost && (
        <p className={rows.lead}>
          A step can be lost again: <GameText text={lost} />
        </p>
      )}
    </>
  );
}
