import { Fragment } from "react";
import type { ClergyView, FactionAction, Stance } from "@/game/factionTypes";
import { useAddress } from "@/app/useAddress";
import { GameText } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine } from "@/game/types";
import { InStance, WhatFollows, Where } from "./StanceActions";
import { changedActions, compared, isTheSame, type Difference, type Form } from "./stanceForms";
import { readCount } from "./words";
import rows from "./rows.module.css";
import styles from "./Stances.module.css";

interface StancesProps {
  stances: Stance[];
  actions: FactionAction[];
  /** Of what the prices of the actions grow with. */
  highestLevel?: number;
}

/** How each stance comes about, and what is so all the time in it. What only an action brings about stands with that action. */
export function Stances({ stances, actions, highestLevel }: StancesProps) {
  const count = readCount(useAddress().params.get("level"), highestLevel);
  const lines = compared(stances.map(({ forms: [first] }) => first.effects));
  const same = lines.filter(isTheSame);
  const others = lines.filter((line) => !isTheSame(line));
  const later = stances.flatMap(({ name, forms: [first, ...others] }) => others.map((form) => ({ name, first, form })));
  return (
    <>
      <dl className={rows.rows}>
        {stances.map(({ name, forms: [first] }, index) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <HowItComes openedBy={first.openedBy} stance={name} />
              {others.some(({ amounts }) => !!amounts[index]) && (
                <p>
                  <Lines lines={others} of={index} />
                </p>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {same.length > 0 && (
        <p className={styles.same}>
          The same in all of them: <Lines lines={same} of={0} />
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

/** The lines that one of the stances has. */
function Lines({ lines, of: stance }: { lines: Difference[]; of: number }) {
  return lines
    .filter(({ amounts }) => !!amounts[stance])
    .map(({ of, words, amounts }, index) => (
      <Fragment key={words}>
        {index > 0 && " · "}
        {amounts[stance] !== "Yes" && amounts[stance]} <GameText text={of} />
      </Fragment>
    ));
}

/** "comes by itself with New Dawn, or chosen in Forgotten Power, A Gamble": most answers have the name of the stance. */
function HowItComes({ openedBy, stance }: { openedBy: Form["openedBy"]; stance: string }) {
  const chosen = openedBy.filter(({ answer }) => answer === stance);
  const others = openedBy.filter(({ answer }) => answer !== stance);
  return (
    <>
      <Openings openedBy={others} />
      {others.length > 0 && chosen.length > 0 && ", or "}
      {chosen.map(({ quest, sometimes }, index) => (
        <Fragment key={quest.key}>
          {index === 0 ? "chosen " : ", "}
          {sometimes && "sometimes "}
          {(index === 0 || sometimes) && "in "}
          <ThingLink thing={quest} />
        </Fragment>
      ))}
    </>
  );
}

/** What leads to a stance. */
function Openings({ openedBy }: { openedBy: Form["openedBy"] }) {
  return openedBy.map(({ quest, answer, sometimes }, index) => (
    <Fragment key={index}>
      {index > 0 && ", or "}
      {answer === undefined ? "comes by itself with " : `${sometimes ? "sometimes " : ""}after “${answer}” in `}
      <ThingLink thing={quest} />
    </Fragment>
  ));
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
        {stance}, <Openings openedBy={form.openedBy} />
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
