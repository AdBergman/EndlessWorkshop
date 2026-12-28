import { Fragment } from "react";
import type { ClergyView, FactionAction, Stance } from "@/game/factionTypes";
import { useAddress } from "@/app/useAddress";
import { GameText } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine } from "@/game/types";
import { InStance, WhatFollows, Where } from "./StanceActions";
import { changedActions, compared, isTheSame, type Form } from "./stanceForms";
import { readCount } from "./words";
import table from "./Actions.module.css";
import styles from "./Stances.module.css";

interface StancesProps {
  stances: Stance[];
  actions: FactionAction[];
  /** Of what the prices of the actions grow with. */
  highestLevel?: number;
}

/** What differs between the stances, side by side. What only an action brings about stands with that action. */
export function Stances({ stances, actions, highestLevel }: StancesProps) {
  const count = readCount(useAddress().params.get("level"), highestLevel);
  const lines = compared(stances.map(({ forms: [first] }) => first.effects));
  const same = lines.filter(isTheSame);
  const later = stances.flatMap(({ name, forms: [first, ...others] }) => others.map((form) => ({ name, first, form })));
  return (
    <>
      <table className={`${table.table} ${styles.stances}`}>
        <thead>
          <tr>
            <td />
            {stances.map(({ name }) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines
            .filter((line) => !isTheSame(line))
            .map(({ of, words, amounts }) => (
              <tr key={words}>
                <th scope="row">
                  <GameText text={of} />
                </th>
                {amounts.map((amount, index) => (
                  <td key={index}>{amount ? <strong>{amount}</strong> : <span className="muted">None</span>}</td>
                ))}
              </tr>
            ))}
          <tr className={styles.from}>
            <th scope="row">Chosen in</th>
            {stances.map(({ name, forms: [first] }) => (
              <td key={name}>
                {first.openedBy.map((opening, index) => (
                  <div key={index}>
                    <Opening opening={opening} stance={name} />
                  </div>
                ))}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      {same.length > 0 && (
        <p className={styles.same}>
          The same in all of them:{" "}
          {same.map(({ of, words, amounts: [amount] }, index) => (
            <Fragment key={words}>
              {index > 0 && " · "}
              {amount !== "Yes" && amount} <GameText text={of} />
            </Fragment>
          ))}
        </p>
      )}
      {later.length > 0 && (
        <details className={styles.later}>
          <summary>
            What a stance can become later in the story <span className="muted">{later.length}, only what changes</span>
          </summary>
          <div className={styles.forms}>
            {later.map(({ name, first, form }, index) => (
              <Later key={index} stance={name} first={first} form={form} actions={actions} count={count} />
            ))}
          </div>
        </details>
      )}
    </>
  );
}

/** What leads to a stance. `stance` leaves out the answer that has its name. */
function Opening({ opening: { quest, answer, sometimes }, stance }: { opening: Form["openedBy"][number]; stance?: string }) {
  if (answer === undefined) {
    return (
      <>
        comes by itself with <ThingLink thing={quest} />
      </>
    );
  }
  return (
    <>
      {sometimes && "sometimes "}
      {!stance && "after "}
      {answer !== stance && `“${answer}” in `}
      <ThingLink thing={quest} />
    </>
  );
}

interface LaterProps {
  stance: string;
  first: Form;
  form: Form;
  actions: FactionAction[];
  count: number;
}

/** A later form of a stance: only what is not as it was at first. */
function Later({ stance, first, form, actions, count }: LaterProps) {
  return (
    <div>
      <h4>
        {stance},{" "}
        {form.openedBy.map((opening, index) => (
          <Fragment key={index}>
            {index > 0 && ", or "}
            <Opening opening={opening} />
          </Fragment>
        ))}
      </h4>
      <Changes from={first.effects} to={form.effects} />
      {changedActions(first, form).map(({ before, view }) => {
        const action = actions.find(({ ref }) => ref.key === view.action.key);
        const isAllNew = before?.clergy !== view.clergy || before.priceTimes !== view.priceTimes;
        return (
          <div key={view.action.key} className={styles.action}>
            <h5>{view.action.name}</h5>
            {before && !isAllNew && <ChangedAction before={before} view={view} />}
            {action && isAllNew && <InStance view={view} action={action} count={count} />}
          </div>
        );
      })}
    </div>
  );
}

/** What an action gives now and what follows it, where the price and the clergy are as before. */
function ChangedAction({ before, view }: { before: ClergyView; view: ClergyView }) {
  const isNew = (part: (one: ClergyView) => unknown) => JSON.stringify(part(view)) !== JSON.stringify(part(before));
  const gone = before.then.filter(({ status }) => !view.then.some((one) => one.status.key === status.key));
  return (
    <>
      {isNew(({ gives }) => gives) && (
        <>
          <Where view={view} />
          <Changes from={before.gives} to={view.gives} />
        </>
      )}
      {isNew(({ then, councilEventChance }) => [then, councilEventChance]) && <WhatFollows view={view} />}
      {gone.length > 0 && <p>No longer: {gone.map(({ status }) => status.name).join(", ")}</p>}
    </>
  );
}

function Changes({ from, to }: { from: EffectLine[]; to: EffectLine[] }) {
  return (
    <ul>
      {compared([from, to])
        .filter((line) => !isTheSame(line))
        .map(({ of, words, amounts: [before, now] }) => (
          <li key={words}>
            {now ? (
              <>
                <strong>{now}</strong> {before && `instead of ${before}: `}
              </>
            ) : (
              `No longer: ${before} `
            )}
            <GameText text={of} />
          </li>
        ))}
    </ul>
  );
}
