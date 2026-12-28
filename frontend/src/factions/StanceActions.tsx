import { useAddress } from "@/app/useAddress";
import { PlaceLink } from "@/app/PlaceLink";
import type { ClergyView, FactionAction, MajorFactionAnswer, Stance } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import type { EffectLine, Ref } from "@/game/types";
import { phone, useMedia } from "@/parts/useMedia";
import { turns } from "@/game/words";
import { ActionHead } from "./Actions";
import part from "./Part.module.css";
import { growsWith, priceFor } from "./stanceForms";
import tables from "./table.module.css";
import { lineInWords, readCount } from "./words";
import actionStyles from "./Actions.module.css";
import styles from "./StanceActions.module.css";

/** The word of the glossary that says how these actions work: they are paid beside the research, and not in every season. */
const howTheyWork = "GameHolyOculumAction";

interface StanceActionsProps {
  faction: MajorFactionAnswer;
  actions: FactionAction[];
}

/** Actions that cost and do something else in each stance. */
export function StanceActions({ faction, actions }: StanceActionsProps) {
  const { stances, terms, howProjectsArePaid, beforeTheStances, highestLevel } = faction;
  const { params, adjust } = useAddress();
  const isPhone = useMedia(phone);
  const count = readCount(params.get("level"), highestLevel);
  const counted = growsWith(actions);
  const chosen = stances.find(({ name }) => name === params.get("stance")) ?? stances[0];
  const shown = isPhone ? [chosen] : stances;
  const work = terms.find(({ ref }) => ref.key === howTheyWork)?.text;
  return (
    <>
      <p className={part.lead}>For each stance: the price, what the clergy says, what the action gives, and what follows.</p>
      {work && (
        <p className={part.lead}>
          <GameText text={work} />
        </p>
      )}
      {howProjectsArePaid && (
        <p className={part.lead}>
          <GameText text={howProjectsArePaid} />
        </p>
      )}
      {beforeTheStances && (
        <p className={part.lead}>
          Before the first stance: “<GameText text={beforeTheStances.text} />”
        </p>
      )}
      <div className={styles.choices}>
        {counted && (
          <div role="group" aria-label={counted} className={styles.count}>
            {counted}
            <Step name="One less" isEnd={count === 1} onPress={() => adjust({ level: count > 2 ? `${count - 1}` : null })}>
              −
            </Step>
            <output>{count}</output>
            <Step name="One more" isEnd={count === highestLevel} onPress={() => adjust({ level: `${count + 1}` })}>
              +
            </Step>
          </div>
        )}
        {isPhone && (
          <div role="group" aria-label="Stance" className={styles.stances}>
            {stances.map((stance) => (
              <button key={stance.name} aria-pressed={stance === chosen} onClick={() => adjust({ stance: stance.name })}>
                {stance.name}
              </button>
            ))}
          </div>
        )}
      </div>
      <table className={`${tables.table} ${actionStyles.table} ${styles.actions}`}>
        <thead>
          <tr>
            <th scope="col">Action</th>
            {shown.map(({ name }) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {actions.map((action) => (
            <tr key={action.ref.key}>
              <ActionHead
                action={action}
                note={action.costs.map(({ amount, currency }) => `${amount} ${currency.name}, before the stance`).join(" · ")}
                counted={counted}
                count={count}
              />
              {shown.map(({ name, forms: [form] }) => {
                const view = form.actions.find((one) => one.action.key === action.ref.key);
                return <td key={name}>{view && <InStance view={view} action={action} count={count} />}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <Statuses stances={stances} />
    </>
  );
}

interface StepProps {
  name: string;
  /** There is no further one. The button stays where the keyboard is, and does nothing. */
  isEnd: boolean;
  onPress: () => void;
  children: string;
}

const Step = ({ name, isEnd, onPress, children }: StepProps) => (
  <button aria-label={name} aria-disabled={isEnd} onClick={() => !isEnd && onPress()}>
    {children}
  </button>
);

const places = { settlement: "In that City:", observatory: "On that Observatory:", population: "On those Populations:" };

/** Where something holds that an action gives. */
export const Where = ({ view: { where } }: { view: ClergyView }) => where && <p>{places[where]}</p>;

interface InStanceProps {
  view: ClergyView;
  action: FactionAction;
  /** How many there are of what the price grows with. */
  count: number;
}

/** One action in one stance. */
export function InStance({ view, action, count }: InStanceProps) {
  const { clergy, forbidden, priceTimes, gives } = view;
  if (forbidden) {
    return (
      <div className={styles.view}>
        <strong className={styles.forbidden}>{clergy}</strong>
        <p>You cannot use it</p>
      </div>
    );
  }
  return (
    <div className={styles.view}>
      <strong>{priceFor(action, count, priceTimes)}</strong>
      <strong>{clergy}</strong>
      <Where view={view} />
      <EffectLines effects={gives} />
      <WhatFollows view={view} />
    </div>
  );
}

/** What comes after an action, everywhere in the empire. */
export function WhatFollows({ view: { then, councilEventChance } }: { view: ClergyView }) {
  const lasting = [...new Set(then.map((one) => one.turns))];
  return (
    <div className={styles.view}>
      {lasting.map((amount) => (
        <div key={amount ?? 0} className={styles.follows}>
          In all your Cities and Camps{amount !== undefined && `, for ${turns(amount)}`}:
          <ul>
            {then
              .filter((one) => one.turns === amount)
              .map(({ status, text, effects }) => (
                <li key={status.key}>
                  <em>{text ? <PlaceLink id={placeOf(status)}>{status.name}</PlaceLink> : status.name}</em>
                  {effects.map((line, index) => (
                    <span key={index}>
                      {index > 0 ? " · " : ": "}
                      <GameText text={line.text} />
                      {isEachTurn(line) && " each turn"}
                    </span>
                  ))}
                </li>
              ))}
          </ul>
        </div>
      ))}
      {councilEventChance !== undefined && <p>{councilEventChance * 100}% chance of an event in the Council</p>}
    </div>
  );
}

const placeOf = (status: Ref) => `status-${status.key}`;

/** What some statuses do is not in numbers. The game's text about them stands here once, and their names lead to it. */
function Statuses({ stances }: { stances: Stance[] }) {
  const all = stances.flatMap(({ forms }) => forms.flatMap(({ actions }) => actions.flatMap(({ then }) => then)));
  const explained = all.filter(({ status, text }, index) => text && all.findIndex((other) => other.status.key === status.key) === index);
  return explained.map(({ status, text = [] }) => (
    <p key={status.key} id={placeOf(status)} tabIndex={-1} className={styles.status}>
      <strong>{status.name}:</strong> <GameText text={text} />
    </p>
  ));
}

/** What a City makes, by the icons that stand before the words. */
const madeEachTurn = new Set(["CultureColored", "DustColored", "FoodColored", "IndustryColored", "MoneyColored", "ScienceColored"]);

/** A plain amount of what a City makes comes every turn. A share of it says so by itself, and Approval is a level. */
const isEachTurn = (line: EffectLine) => /^[+-]\s?[\d.]+ /.test(lineInWords(line)) && line.text.some(({ icon }) => !!icon && madeEachTurn.has(icon));
