import { Fragment } from "react";
import type { FactionAction, Stance } from "@/game/factionTypes";
import { useAddress } from "@/app/useAddress";
import { GameText } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import { InStance, WhatFollows } from "./StanceActions";
import { changedActions, compared, isTheSame, type Form } from "./stanceForms";
import { readCount } from "./words";
import table from "./Actions.module.css";
import styles from "./Stances.module.css";

/** What differs between the stances, side by side. What they do to the prices of the actions stands with those. */
export function Stances({ stances, actions }: { stances: Stance[]; actions: FactionAction[] }) {
  const lines = compared(stances.map(({ forms: [first] }) => first));
  const same = lines.filter(isTheSame);
  const later = stances.flatMap(({ name, forms: [first, ...others] }) => others.map((form) => ({ name, first, form })));
  return (
    <>
      <p className={table.lead}>Choices in your story put your empire into one of them.</p>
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
              <Later key={index} stance={name} first={first} form={form} actions={actions} />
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

/** A later form of a stance: only what is not as it was at first. */
function Later({ stance, first, form, actions }: { stance: string; first: Form; form: Form; actions: FactionAction[] }) {
  const { params } = useAddress();
  const lines = compared([first, form]).filter((line) => !isTheSame(line));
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
      <ul>
        {lines.map(({ of, words, amounts: [before, now] }) => (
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
      {changedActions(first, form).map(({ view, isOnlyWhatFollows }) => {
        const action = actions.find(({ ref }) => ref.key === view.action.key);
        return (
          <div key={view.action.key} className={styles.action}>
            <h5>{view.action.name}</h5>
            {isOnlyWhatFollows || !action ? (
              <WhatFollows view={view} />
            ) : (
              <InStance form={form} view={view} action={action} count={readCount(params.get("level"))} />
            )}
          </div>
        );
      })}
    </div>
  );
}
